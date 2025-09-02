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
    const metaDataPath = join(__dirname, "../sample-data/metaData.sample.json");
    const techDataPath = join(__dirname, "../sample-data/techData.sample.json");
    const techIndexPath = join(
      __dirname,
      "../sample-data/techIndex.sample.json"
    );

    // Function to parse UTF-16LE NDJSON files
    const parseNDJSON = (filePath: string) => {
      const buffer = fs.readFileSync(filePath);
      const content = buffer.toString("utf16le");
      const lines = content.split("\r\n").filter((line) => line.trim());
      console.log("First line:", lines[0]);
      return lines.map((line) => {
        try {
          return JSON.parse(line);
        } catch (e) {
          console.error("Error parsing line:", line);
          throw e;
        }
      });
    };

    // Read and parse NDJSON files
    const metaData = parseNDJSON(metaDataPath).reduce(
      (acc, item: any) => ({ ...acc, [item.D]: item }),
      {}
    );

    const techData = parseNDJSON(techDataPath).reduce(
      (acc, item: any) => ({ ...acc, [item.D]: item }),
      {}
    );

    const techIndex = parseNDJSON(techIndexPath);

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
