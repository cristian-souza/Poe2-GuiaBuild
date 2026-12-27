import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  builds,
  comments,
  userSavedBuilds,
  users,
} from "@/db/schema";

export interface AdminStats {
  totalUsers: number;
  verifiedCreators: number;
  verifiedEmails: number;
  publishedBuilds: number;
  draftBuilds: number;
  savedBuilds: number;
  totalVotes: number;
  totalComments: number;
}

export interface AdminUserRow {
  id: string;
  name: string;
  username: string | null;
  email: string;
  role: string;
  isVerifiedCreator: boolean;
  emailVerified: boolean;
  hasPassword: boolean;
  publishedBuildsCount: number;
  savedBuildsCount: number;
  createdAt: string;
}

export interface AdminBuildRow {
  id: string;
  slug: string;
  titlePt: string;
  authorId: string | null;
  authorName: string;
  classId: string;
  ascendancyId: string;
  mainSkillPt: string;
  buildType: string;
  tierRank: string;
  status: string;
  isVerified: boolean;
  votesCount: number;
  patchCode: string;
  updatedAt: string;
}

export interface AdminSavedBuildRow {
  id: string;
  name: string;
  fileName: string;
  classId: string;
  ascendancyId: string;
  source: string;
  userId: string;
  ownerName: string;
  ownerEmail: string;
  updatedAt: string;
}

export interface AdminCommentRow {
  id: string;
  body: string;
  createdAt: string;
  userId: string;
  authorName: string;
  authorEmail: string;
  buildId: string;
  buildTitle: string;
  buildSlug: string;
}

export interface AdminOverviewPayload {
  stats: AdminStats;
  users: AdminUserRow[];
  builds: AdminBuildRow[];
  savedBuilds: AdminSavedBuildRow[];
  comments: AdminCommentRow[];
}

const EMPTY_OVERVIEW: AdminOverviewPayload = {
  stats: {
    totalUsers: 0,
    verifiedCreators: 0,
    verifiedEmails: 0,
    publishedBuilds: 0,
    draftBuilds: 0,
    savedBuilds: 0,
    totalVotes: 0,
    totalComments: 0,
  },
  users: [],
  builds: [],
  savedBuilds: [],
  comments: [],
};

function toIsoSafe(value: Date | string | null | undefined): string {
  if (!value) return new Date(0).toISOString();
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? new Date(0).toISOString()
    : parsed.toISOString();
}

export async function getAdminOverviewData(): Promise<AdminOverviewPayload> {
  if (!db) return EMPTY_OVERVIEW;

  // Consolida contagens em 1 consulta + 6 consultas de listagem (respeitando pool max: 10)
  const [
    countsResult,
    userRows,
    userPublishedCounts,
    userSavedCounts,
    buildRows,
    savedBuildRows,
    commentRows,
  ] = await Promise.all([
    db.execute(sql`
      SELECT
        (SELECT count(*)::int FROM users) AS total_users,
        (SELECT count(*)::int FROM users WHERE is_verified_creator = true) AS verified_creators,
        (SELECT count(*)::int FROM users WHERE email_verified IS NOT NULL) AS verified_emails,
        (SELECT count(*)::int FROM builds WHERE status = 'published') AS published_builds,
        (SELECT count(*)::int FROM builds WHERE status = 'draft') AS draft_builds,
        (SELECT count(*)::int FROM user_saved_builds) AS saved_builds,
        (SELECT count(*)::int FROM build_votes) AS total_votes,
        (SELECT count(*)::int FROM comments) AS total_comments
    `),
    db
      .select({
        id: users.id,
        name: users.name,
        username: users.username,
        email: users.email,
        role: users.role,
        isVerifiedCreator: users.isVerifiedCreator,
        emailVerified: users.emailVerified,
        passwordHash: users.passwordHash,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(200),
    db
      .select({
        authorId: builds.authorId,
        value: sql<number>`count(*)::int`,
      })
      .from(builds)
      .where(and(isNotNull(builds.authorId), eq(builds.status, "published")))
      .groupBy(builds.authorId),
    db
      .select({
        userId: userSavedBuilds.userId,
        value: sql<number>`count(*)::int`,
      })
      .from(userSavedBuilds)
      .groupBy(userSavedBuilds.userId),
    db
      .select({
        id: builds.id,
        slug: builds.slug,
        titlePt: builds.titlePt,
        authorId: builds.authorId,
        authorName: builds.authorName,
        classId: builds.classId,
        ascendancyId: builds.ascendancyId,
        mainSkillPt: builds.mainSkillPt,
        buildType: builds.buildType,
        tierRank: builds.tierRank,
        status: builds.status,
        isVerified: builds.isVerified,
        votesCount: builds.votesCount,
        patchCode: builds.patchCode,
        updatedAt: builds.updatedAt,
      })
      .from(builds)
      .orderBy(desc(builds.updatedAt))
      .limit(200),
    db
      .select({
        id: userSavedBuilds.id,
        name: userSavedBuilds.name,
        fileName: userSavedBuilds.fileName,
        classId: userSavedBuilds.classId,
        ascendancyId: userSavedBuilds.ascendancyId,
        source: userSavedBuilds.source,
        userId: userSavedBuilds.userId,
        updatedAt: userSavedBuilds.updatedAt,
        ownerName: users.name,
        ownerEmail: users.email,
      })
      .from(userSavedBuilds)
      .leftJoin(users, eq(userSavedBuilds.userId, users.id))
      .orderBy(desc(userSavedBuilds.updatedAt))
      .limit(200),
    db
      .select({
        id: comments.id,
        body: comments.body,
        createdAt: comments.createdAt,
        userId: comments.userId,
        authorName: users.name,
        authorEmail: users.email,
        buildId: comments.buildId,
        buildTitle: builds.titlePt,
        buildSlug: builds.slug,
      })
      .from(comments)
      .leftJoin(users, eq(comments.userId, users.id))
      .leftJoin(builds, eq(comments.buildId, builds.id))
      .orderBy(desc(comments.createdAt))
      .limit(200),
  ]);

  const countsRow = (
    Array.isArray(countsResult) ? countsResult[0] : undefined
  ) as Record<string, unknown> | undefined;

  const publishedMap = new Map<string, number>();
  for (const row of userPublishedCounts) {
    if (row.authorId) publishedMap.set(row.authorId, Number(row.value ?? 0));
  }

  const savedMap = new Map<string, number>();
  for (const row of userSavedCounts) {
    savedMap.set(row.userId, Number(row.value ?? 0));
  }

  return {
    stats: {
      totalUsers: Number(countsRow?.total_users ?? userRows.length),
      verifiedCreators: Number(countsRow?.verified_creators ?? 0),
      verifiedEmails: Number(countsRow?.verified_emails ?? 0),
      publishedBuilds: Number(countsRow?.published_builds ?? 0),
      draftBuilds: Number(countsRow?.draft_builds ?? 0),
      savedBuilds: Number(countsRow?.saved_builds ?? savedBuildRows.length),
      totalVotes: Number(countsRow?.total_votes ?? 0),
      totalComments: Number(countsRow?.total_comments ?? commentRows.length),
    },
    users: userRows.map((u) => ({
      id: u.id,
      name: u.name ?? "Exilado",
      username: u.username,
      email: u.email ?? "",
      role: u.role,
      isVerifiedCreator: u.isVerifiedCreator,
      emailVerified: Boolean(u.emailVerified),
      hasPassword: Boolean(u.passwordHash),
      publishedBuildsCount: publishedMap.get(u.id) ?? 0,
      savedBuildsCount: savedMap.get(u.id) ?? 0,
      createdAt: toIsoSafe(u.createdAt),
    })),
    builds: buildRows.map((b) => ({
      ...b,
      updatedAt: toIsoSafe(b.updatedAt),
    })),
    savedBuilds: savedBuildRows.map((sb) => ({
      id: sb.id,
      name: sb.name,
      fileName: sb.fileName,
      classId: sb.classId,
      ascendancyId: sb.ascendancyId,
      source: sb.source,
      userId: sb.userId,
      ownerName: sb.ownerName ?? "Exilado",
      ownerEmail: sb.ownerEmail ?? "",
      updatedAt: toIsoSafe(sb.updatedAt),
    })),
    comments: commentRows.map((c) => ({
      id: c.id,
      body: c.body,
      createdAt: toIsoSafe(c.createdAt),
      userId: c.userId,
      authorName: c.authorName ?? "Exilado",
      authorEmail: c.authorEmail ?? "",
      buildId: c.buildId,
      buildTitle: c.buildTitle ?? "Build removida",
      buildSlug: c.buildSlug ?? "",
    })),
  };
}
