import { PrismaClient } from "@prisma/client";
import * as fs from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const prisma = new PrismaClient();

async function main() {
  try {
    // Read and parse the sample data files
    const metaDataPath = join(
      __dirname,
      "../sample-data/metaData.processed.json"
    );
    const techDataPath = join(
      __dirname,
      "../sample-data/techData.processed.json"
    );
    const techIndexPath = join(
      __dirname,
      "../sample-data/techIndex.sample.json"
    );

    // Read and parse JSON files
    const { data: metaDataArray } = JSON.parse(
      fs.readFileSync(metaDataPath, "utf8")
    );
    const { data: techDataArray } = JSON.parse(
      fs.readFileSync(techDataPath, "utf8")
    );
    const techIndex = JSON.parse(fs.readFileSync(techIndexPath, "utf8"));

    // Convert arrays to lookup objects
    const metaData = metaDataArray.reduce(
      (acc, item: any) => ({ ...acc, [item.D]: item }),
      {}
    );

    const techData = techDataArray.reduce(
      (acc, item: any) => ({ ...acc, [item.D]: item }),
      {}
    );

    console.log("Seeding technologies...");
    for (const tech of techIndex) {
      await prisma.technology.create({
        data: {
          name: tech.Name,
          parent: tech.Parent || null,
          isPremium: tech.Premium === "Yes",
          description: tech.Description || null,
          link: tech.Link || null,
          trendsLink: tech.TrendsLink || null,
          category: tech.Category,
          subCategoriesJson: tech.SubCategories?.length
            ? JSON.stringify(tech.SubCategories)
            : null,
          firstAdded: tech.FirstAdded ? new Date(tech.FirstAdded) : null,
        },
      });
    }

    console.log("Seeding companies...");
    for (const [domain, data] of Object.entries(metaData)) {
      const companyData = data as any;
      await prisma.company.create({
        data: {
          domain,
          name: companyData.CN || null,
          city: companyData.C || null,
          state: companyData.ST || null,
          country: companyData.CO || null,
          zipCode: companyData.Z || null,
          category: companyData.CAT || null,
          socialLinksJson: companyData.S?.length
            ? JSON.stringify(companyData.S)
            : null,
          phonesJson: companyData.T?.length
            ? JSON.stringify(companyData.T)
            : null,
          emailsJson: companyData.E?.length
            ? JSON.stringify(companyData.E)
            : null,
          people: {
            create:
              companyData.P?.map((person: any) => ({
                name: person.Name,
                title: person.Title || null,
              })) || [],
          },
        },
      });
    }

    console.log("Seeding company technologies...");
    for (const [domain, data] of Object.entries(techData)) {
      const techData = data as any;
      const company = await prisma.company.findUnique({ where: { domain } });
      if (!company) continue;

      for (const tech of techData.T) {
        const technology = await prisma.technology.findUnique({
          where: { name: tech.N },
        });
        if (!technology) continue;

        await prisma.companyTechnology.create({
          data: {
            companyId: company.id,
            technologyId: technology.id,
            subdomain: techData.SD || null,
            firstSeen: new Date(tech.FD),
            lastSeen: new Date(tech.LD),
          },
        });
      }
    }

    console.log("Seeding completed successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
