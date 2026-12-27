import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  primaryKey,
  uuid,
  index,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "next-auth/adapters";

// ============================================================
// Auth.js v5 + Usuários / Criadores
// ============================================================

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  username: text("username").unique(),
  email: text("email").unique(),
  emailVerified: timestamp("email_verified", { mode: "date" }),
  passwordHash: text("password_hash"),
  image: text("image"),
  isVerifiedCreator: boolean("is_verified_creator").notNull().default(false),
  role: text("role").notNull().default("user"), // "user" | "creator" | "admin"
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
  ]
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => [primaryKey({ columns: [vt.identifier, vt.token] })]
);

// ============================================================
// Domínio Path of Exile 2
// ============================================================

export const patches = pgTable("patches", {
  code: text("code").primaryKey(), // ex: "1.0"
  name: text("name").notNull(), // ex: "Conquerors of Wraeclast"
  isCurrent: boolean("is_current").notNull().default(false),
  releasedAt: timestamp("released_at").notNull().defaultNow(),
});

export const poeClasses = pgTable("poe_classes", {
  id: text("id").primaryKey(), // ex: "duelist"
  namePt: text("name_pt").notNull(),
  nameEn: text("name_en").notNull(),
  primaryAttributes: text("primary_attributes").array().notNull(), // ["STR", "DEX"]
  accentColor: text("accent_color").notNull(),
});

export const ascendancies = pgTable("ascendancies", {
  id: text("id").primaryKey(), // ex: "master-at-arms"
  classId: text("class_id")
    .notNull()
    .references(() => poeClasses.id, { onDelete: "cascade" }),
  namePt: text("name_pt").notNull(),
  nameEn: text("name_en").notNull(),
  taglinePt: text("tagline_pt").notNull(),
});

export const gameEntitiesDb = pgTable("game_entities_db", {
  id: text("id").primaryKey(),
  type: text("type").notNull(), // "unique" | "gem" | "support" | "rune" | "keystone"
  namePt: text("name_pt").notNull(),
  nameEn: text("name_en").notNull(),
  baseTypeEn: text("base_type_en"),
  rarity: text("rarity").notNull().default("unique"), // "normal" | "magic" | "rare" | "unique" | "gem"
  attribute: text("attribute"), // "STR" | "DEX" | "INT" | "SPIRIT" | null
  slot: text("slot"),
  statsJson: jsonb("stats_json").notNull(),
  patchCode: text("patch_code")
    .notNull()
    .references(() => patches.code),
});

export const builds = pgTable("builds", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  titlePt: text("title_pt").notNull(),
  titleEn: text("title_en").notNull(),
  summaryPt: text("summary_pt").notNull(),
  authorId: text("author_id").references(() => users.id, {
    onDelete: "set null",
  }),
  authorName: text("author_name").notNull(),
  isVerified: boolean("is_verified").notNull().default(false),
  patchCode: text("patch_code")
    .notNull()
    .references(() => patches.code),
  classId: text("class_id")
    .notNull()
    .references(() => poeClasses.id),
  ascendancyId: text("ascendancy_id")
    .notNull()
    .references(() => ascendancies.id),
  mainSkillPt: text("main_skill_pt").notNull(),
  mainSkillEn: text("main_skill_en").notNull(),
  buildType: text("build_type").notNull(), // "starter" | "endgame" | "speed-leveling"
  budgetTier: text("budget_tier").notNull(), // "ssf-zero" | "barato" | "medio" | "alto"
  tierRank: text("tier_rank").notNull().default("A"), // "S" | "A" | "B" | "C"
  difficulty: text("difficulty").notNull().default("Moderada"),
  tags: text("tags").array().notNull().default([]),
  youtubeUrl: text("youtube_url"),
  pobCode: text("pob_code"),
  votesCount: integer("votes_count").notNull().default(0),
  status: text("status").notNull().default("published"), // "draft" | "published"
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const buildVariants = pgTable("build_variants", {
  id: uuid("id").defaultRandom().primaryKey(),
  buildId: uuid("build_id")
    .notNull()
    .references(() => builds.id, { onDelete: "cascade" }),
  namePt: text("name_pt").notNull(),
  stageLabel: text("stage_label").notNull(), // ex: "Atos 1-3", "Early Maps", "Endgame"
  sortOrder: integer("sort_order").notNull().default(0),
  skillSetups: jsonb("skill_setups").notNull(),
  gearSlots: jsonb("gear_slots").notNull(),
  passiveTreeData: jsonb("passive_tree_data").notNull(),
  notesMarkdownPt: text("notes_markdown_pt").notNull(),
});

export const buildVotes = pgTable(
  "build_votes",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    buildId: uuid("build_id")
      .notNull()
      .references(() => builds.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (bv) => [primaryKey({ columns: [bv.userId, bv.buildId] })]
);

export const comments = pgTable("comments", {
  id: uuid("id").defaultRandom().primaryKey(),
  buildId: uuid("build_id")
    .notNull()
    .references(() => builds.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ============================================================
// Builds Salvas e Importadas (.build) no Perfil do Usuário
// ============================================================

export const userSavedBuilds = pgTable(
  "user_saved_builds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    fileName: text("file_name").notNull(),
    classId: text("class_id").notNull(),
    ascendancyId: text("ascendancy_id").notNull().default(""),
    allocatedNodeIds: jsonb("allocated_node_ids")
      .$type<string[]>()
      .notNull()
      .default([]),
    attributeChoices: jsonb("attribute_choices")
      .$type<Record<string, "STR" | "DEX" | "INT">>()
      .notNull()
      .default({}),
    rimBonuses: jsonb("rim_bonuses").$type<string[]>().notNull().default([]),
    rawBuildJson: jsonb("raw_build_json"),
    publishedBuildId: uuid("published_build_id").references(() => builds.id, {
      onDelete: "set null",
    }),
    source: text("source").notNull().default("planner"), // "planner" | "imported"
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("user_saved_builds_user_updated_idx").on(
      table.userId,
      table.updatedAt
    ),
  ]
);

// ============================================================
// Snapshots Dinâmicos (Economia, Ladder/Ranking e Castelos)
// ============================================================

export const dataSnapshots = pgTable("data_snapshots", {
  key: text("key").primaryKey(), // "economy" | "ladder" | "castles"
  league: text("league").notNull().default("Standard"),
  source: text("source").notNull().default("fallback"),
  payload: jsonb("payload").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
