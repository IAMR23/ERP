import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PersonCategory } from "@prisma/client";
import type { AuthenticatedUser } from "../../shared/current-user";
import { AuditService } from "../../shared/audit.service";
import { getPagination, pageResponse } from "../../shared/pagination";
import { PrismaService } from "../../shared/prisma.service";
import type { PersonDto } from "./people.dto";

const SEARCH_CANDIDATE_LIMIT = 500;
const MIN_SEARCH_SCORE = 0.52;

type PeopleQuery = {
  companyId?: string;
  category?: PersonCategory;
  status?: "ACTIVE" | "INACTIVE";
  search?: string;
  page?: number;
  pageSize?: number;
};

type SearchablePerson = {
  name: string;
  identificationNumber: string;
  email: string | null;
  phone: string | null;
  createdAt: Date;
};

function normalizeSearch(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function searchTokens(value: string): string[] {
  return normalizeSearch(value).split(" ").filter(Boolean);
}

function digitsOnly(value: string | null | undefined): string {
  return (value ?? "").replace(/\D/g, "");
}

function levenshteinDistance(left: string, right: string): number {
  if (left === right) return 0;
  if (left.length === 0) return right.length;
  if (right.length === 0) return left.length;

  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  const current = Array.from({ length: right.length + 1 }, () => 0);

  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    current[0] = leftIndex;
    const leftChar = left[leftIndex - 1];
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const substitutionCost = leftChar === right[rightIndex - 1] ? 0 : 1;
      current[rightIndex] = Math.min(
        previous[rightIndex]! + 1,
        current[rightIndex - 1]! + 1,
        previous[rightIndex - 1]! + substitutionCost
      );
    }
    previous.splice(0, previous.length, ...current);
  }

  return previous[right.length]!;
}

function tokenSimilarity(field: string, queryTokens: string[]): number {
  if (queryTokens.length === 0) return 0;
  const fieldTokens = field.split(" ").filter(Boolean);
  if (fieldTokens.length === 0) return 0;

  const scores = queryTokens.map((queryToken) => {
    if (fieldTokens.some((fieldToken) => fieldToken === queryToken)) return 1;
    if (fieldTokens.some((fieldToken) => fieldToken.startsWith(queryToken))) return 0.92;
    if (fieldTokens.some((fieldToken) => fieldToken.includes(queryToken))) return 0.82;
    if (queryToken.length < 3) return 0;

    return fieldTokens.reduce((best, fieldToken) => {
      if (fieldToken.length < 3) return best;
      const distance = levenshteinDistance(queryToken, fieldToken);
      const similarity = 1 - distance / Math.max(queryToken.length, fieldToken.length);
      return Math.max(best, similarity >= 0.66 ? similarity * 0.76 : 0);
    }, 0);
  });

  if (scores.some((score) => score === 0)) return 0;
  return scores.reduce((total, score) => total + score, 0) / scores.length;
}

function personSearchScore(person: SearchablePerson, search: string): number {
  const normalizedSearch = normalizeSearch(search);
  if (!normalizedSearch) return 0;

  const queryTokens = searchTokens(search);
  const fields = [person.identificationNumber, person.name, person.phone, person.email].map(normalizeSearch);
  const combined = fields.filter(Boolean).join(" ");
  let score = 0;

  for (const field of [...fields, combined]) {
    if (!field) continue;
    if (field === normalizedSearch) score = Math.max(score, 1);
    if (field.startsWith(normalizedSearch)) score = Math.max(score, 0.94);
    if (field.includes(normalizedSearch)) score = Math.max(score, 0.86);
    score = Math.max(score, tokenSimilarity(field, queryTokens));
  }

  const queryDigits = digitsOnly(search);
  if (queryDigits.length >= 2) {
    const identificationDigits = digitsOnly(person.identificationNumber);
    const phoneDigits = digitsOnly(person.phone);
    if (identificationDigits === queryDigits) score = Math.max(score, 1);
    if (identificationDigits.startsWith(queryDigits)) score = Math.max(score, 0.96);
    if (identificationDigits.includes(queryDigits)) score = Math.max(score, 0.9);
    if (phoneDigits.includes(queryDigits)) score = Math.max(score, 0.72);
  }

  return score;
}

@Injectable()
export class PeopleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async list(user: AuthenticatedUser, query: PeopleQuery) {
    const { skip, take, page, pageSize } = getPagination(query);
    const search = query.search?.trim();
    const where = {
      tenantId: user.tenantId,
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.status ? { status: query.status } : {})
    };

    if (search) {
      const tokenFilters = searchTokens(search)
        .filter((token) => token.length >= 2)
        .flatMap((token) => [
          { name: { contains: token, mode: "insensitive" as const } },
          { email: { contains: token, mode: "insensitive" as const } },
          { phone: { contains: token, mode: "insensitive" as const } },
          { identificationNumber: { contains: token, mode: "insensitive" as const } }
        ]);
      const [recentCandidates, directCandidates] = await Promise.all([
        this.prisma.person.findMany({
          where,
          include: { company: true },
          orderBy: { createdAt: "desc" },
          take: SEARCH_CANDIDATE_LIMIT
        }),
        this.prisma.person.findMany({
          where: {
            ...where,
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
              { phone: { contains: search, mode: "insensitive" as const } },
              { identificationNumber: { contains: search, mode: "insensitive" as const } },
              ...tokenFilters
            ]
          },
          include: { company: true },
          orderBy: { createdAt: "desc" },
          take: SEARCH_CANDIDATE_LIMIT
        })
      ]);
      const candidates = [...new Map([...directCandidates, ...recentCandidates].map((person) => [person.id, person])).values()];
      const matches = candidates
        .map((person) => ({ person, score: personSearchScore(person, search) }))
        .filter((match) => match.score >= MIN_SEARCH_SCORE)
        .sort((left, right) => right.score - left.score || right.person.createdAt.getTime() - left.person.createdAt.getTime());

      return pageResponse(matches.slice(skip, skip + take).map((match) => match.person), matches.length, page, pageSize);
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.person.findMany({ where, include: { company: true }, orderBy: { createdAt: "desc" }, skip, take }),
      this.prisma.person.count({ where })
    ]);
    return pageResponse(data, total, page, pageSize);
  }

  async get(user: AuthenticatedUser, id: string) {
    const person = await this.prisma.person.findFirst({
      where: { id, tenantId: user.tenantId },
      include: { company: true }
    });
    if (!person) {
      throw new NotFoundException("Persona no encontrada.");
    }
    return person;
  }

  async create(user: AuthenticatedUser, dto: PersonDto) {
    await this.ensureCompany(user.tenantId, dto.companyId);
    await this.ensureIdentificationAvailable(dto.companyId, dto.identificationNumber);
    const person = await this.prisma.person.create({
      data: { ...dto, tenantId: user.tenantId, createdBy: user.id }
    });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "PERSON_CREATED", entityType: "Person", entityId: person.id, after: person });
    return person;
  }

  async update(user: AuthenticatedUser, id: string, dto: PersonDto) {
    const before = await this.get(user, id);
    await this.ensureCompany(user.tenantId, dto.companyId);
    if (before.companyId !== dto.companyId || before.identificationNumber !== dto.identificationNumber) {
      await this.ensureIdentificationAvailable(dto.companyId, dto.identificationNumber);
    }
    const person = await this.prisma.person.update({ where: { id }, data: dto });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "PERSON_UPDATED", entityType: "Person", entityId: id, before, after: person });
    return person;
  }

  async disable(user: AuthenticatedUser, id: string) {
    const before = await this.get(user, id);
    const person = await this.prisma.person.update({ where: { id }, data: { status: "INACTIVE" } });
    await this.audit.record({ tenantId: user.tenantId, userId: user.id, action: "PERSON_DISABLED", entityType: "Person", entityId: id, before, after: person });
    return person;
  }

  private async ensureCompany(tenantId: string, companyId: string): Promise<void> {
    const company = await this.prisma.company.findFirst({ where: { id: companyId, tenantId, status: "ACTIVE" } });
    if (!company) {
      throw new NotFoundException("Empresa activa no encontrada para este tenant.");
    }
  }

  private async ensureIdentificationAvailable(companyId: string, identificationNumber: string): Promise<void> {
    const exists = await this.prisma.person.findUnique({ where: { companyId_identificationNumber: { companyId, identificationNumber } } });
    if (exists) {
      throw new ConflictException("Ya existe una persona con esa identificacion en la empresa.");
    }
  }
}
