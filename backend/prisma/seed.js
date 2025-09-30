import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
await prisma.counter.upsert({ where:{name:"main"}, update:{}, create:{name:"main", value:0} });
await prisma.$disconnect();
