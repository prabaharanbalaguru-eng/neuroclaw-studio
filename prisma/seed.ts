// prisma/seed.ts
import { PrismaClient, RuleCategory, RuntimeType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Demo user
  const hashed = await bcrypt.hash("demo1234", 12);
  const user = await prisma.user.upsert({
    where: { email: "demo@neuroclaw.io" },
    update: {},
    create: {
      email: "demo@neuroclaw.io",
      name: "Demo User",
      password: hashed,
      plan: "PRO",
    },
  });
  console.log("✅ Demo user:", user.email);

  // Default symbolic rules
  const rules = [
    {
      name: "no_unsafe_exec",
      description: "Blocks shell command execution without explicit human approval",
      category: RuleCategory.SECURITY,
      code: 'IF action.type == "exec" AND NOT human.approved\nTHEN block(action) AND notify("unsafe_exec_attempt")',
      isGlobal: true,
    },
    {
      name: "rate_limit_llm",
      description: "Enforce max 10 LLM calls per agent per minute to prevent runaway costs",
      category: RuleCategory.PERFORMANCE,
      code: "IF agent.llm_calls_per_min > 10\nTHEN throttle(agent) AND log_warn(\"rate_limit_exceeded\")",
      isGlobal: true,
    },
    {
      name: "gdpr_data_egress",
      description: "Prevent PII or user data from leaving the system without explicit consent",
      category: RuleCategory.COMPLIANCE,
      code: 'IF data.contains_pii AND data.destination == "external"\nTHEN block(transfer) AND require(user_consent)',
      isGlobal: true,
    },
    {
      name: "hallucination_guard",
      description: "Flag factual claims below 70% symbolic confidence for human review",
      category: RuleCategory.QUALITY,
      code: "IF claim.confidence_score < 0.70\nTHEN flag(claim, \"verify_needed\") AND defer_to_human()",
      isGlobal: false,
      isActive: false,
    },
    {
      name: "loop_detector",
      description: "Detect and interrupt infinite agent execution loops",
      category: RuleCategory.SAFETY,
      code: "IF agent.consecutive_steps > 50 OR swarm.total_steps > 200\nTHEN interrupt(swarm, \"loop_detected\") AND alert_user()",
      isGlobal: true,
    },
    {
      name: "output_schema_validator",
      description: "Ensure all agent outputs conform to declared output schema",
      category: RuleCategory.QUALITY,
      code: "IF NOT output.matches_schema(agent.output_schema)\nTHEN reject(output) AND request_retry(agent, max=3)",
      isGlobal: false,
      isActive: false,
    },
  ];

  for (const rule of rules) {
    await prisma.symbolicRule.upsert({
      where: {
        id: `seed-${rule.name}`,
      },
      update: rule,
      create: {
        ...rule,
        id: `seed-${rule.name}`,
        userId: user.id,
      },
    });
  }
  console.log(`✅ Seeded ${rules.length} symbolic rules`);

  // Demo swarm
  const swarm = await prisma.swarm.upsert({
    where: { clawLink: "demo-research-swarm" },
    update: {},
    create: {
      name: "Deep Research Swarm",
      description: "Multi-agent pipeline for competitive analysis with symbolic validation",
      isPublic: true,
      runtime: RuntimeType.LANGGRAPH,
      tags: ["research", "hybrid", "verified"],
      clawLink: "demo-research-swarm",
      stars: 24,
      userId: user.id,
    },
  });

  // Seed agents for demo swarm
  const orchestrator = await prisma.agent.create({
    data: {
      swarmId: swarm.id,
      label: "Orchestrator",
      type: "HYBRID",
      agentKind: "ORCHESTRATOR",
      model: "claude-sonnet-4-20250514",
      systemPrompt: "You are the orchestrator. Decompose tasks and route to specialist agents.",
      tools: ["route", "delegate", "monitor"],
      positionX: 80,
      positionY: 120,
    },
  });

  const researcher = await prisma.agent.create({
    data: {
      swarmId: swarm.id,
      label: "Researcher",
      type: "NEURAL",
      agentKind: "RESEARCHER",
      model: "claude-sonnet-4-20250514",
      systemPrompt: "You are a research agent. Search, synthesize, and return structured findings.",
      tools: ["web_search", "summarize", "extract"],
      positionX: 280,
      positionY: 60,
    },
  });

  const validator = await prisma.agent.create({
    data: {
      swarmId: swarm.id,
      label: "Validator",
      type: "SYMBOLIC",
      agentKind: "VALIDATOR",
      model: "rule-engine",
      systemPrompt: "Validate all findings against symbolic rules. Flag violations.",
      tools: ["validate", "assert", "check"],
      positionX: 280,
      positionY: 200,
    },
  });

  const memory = await prisma.agent.create({
    data: {
      swarmId: swarm.id,
      label: "Memory",
      type: "SYMBOLIC",
      agentKind: "MEMORY",
      model: "embeddings",
      systemPrompt: "Manage vector and symbolic memory. Store and retrieve context.",
      tools: ["store", "retrieve", "search"],
      positionX: 480,
      positionY: 120,
    },
  });

  // Connections
  await prisma.agentConnection.createMany({
    data: [
      { swarmId: swarm.id, sourceId: orchestrator.id, targetId: researcher.id, label: "tasks" },
      { swarmId: swarm.id, sourceId: orchestrator.id, targetId: validator.id, label: "validate" },
      { swarmId: swarm.id, sourceId: researcher.id, targetId: memory.id, label: "store" },
      { swarmId: swarm.id, sourceId: validator.id, targetId: memory.id, label: "check" },
    ],
    skipDuplicates: true,
  });

  console.log("✅ Demo swarm seeded with 4 agents");
  console.log("\n🎉 Seed complete!");
  console.log("   Email: demo@neuroclaw.io");
  console.log("   Password: demo1234");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
