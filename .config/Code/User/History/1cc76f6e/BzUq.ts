import { PrismaClient } from "@prisma/client";
import * as fs from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const prisma = new PrismaClient();

async function main() {
  console.log("Starting database seeding...");

  try {
    // Read and parse the sample data files
    const metaDataPath = join(__dirname, "../sample-data/metaData.sample.json");
    const techDataPath = join(__dirname, "../sample-data/techData.sample.json");
    const techIndexPath = join(
      __dirname,
      "../sample-data/techIndex.sample.json"
    );

    console.log("Loading sample data files...");

    // Read and parse JSON files with error handling
    const metaDataArray = JSON.parse(fs.readFileSync(metaDataPath, "utf8"));
    const techDataArray = JSON.parse(fs.readFileSync(techDataPath, "utf8"));
    const techIndex = JSON.parse(fs.readFileSync(techIndexPath, "utf8"));

    console.log(`Loaded ${metaDataArray.length} company records`);
    console.log(`Loaded ${techDataArray.length} tech data records`);
    console.log(`Loaded ${techIndex.length} technology definitions`);

    // Convert arrays to lookup objects for faster lookups
    const metaData = metaDataArray.reduce(
      (acc: any, item: any) => ({ ...acc, [item.D]: item }),
      {}
    );

    const techData = techDataArray.reduce(
      (acc: any, item: any) => ({ ...acc, [item.D]: item }),
      {}
    );

    // Seed technologies with upsert to handle existing records
    console.log("Seeding technologies...");
    let techCount = 0;
    let techSkipped = 0;

    for (const tech of techIndex) {
      try {
        await prisma.technology.upsert({
          where: { name: tech.Name },
          update: {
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
          create: {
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
        techCount++;
      } catch (error) {
        console.warn(`Failed to upsert technology ${tech.Name}:`, error);
        techSkipped++;
      }
    }
    console.log(
      `✓ Processed ${techCount} technologies, skipped ${techSkipped}`
    );

    // Seed companies with upsert to handle existing records
    console.log("Seeding companies...");
    let companyCount = 0;
    let companySkipped = 0;

    for (const [domain, data] of Object.entries(metaData)) {
      const companyData = data as any;

      try {
        // First upsert the company
        const company = await prisma.company.upsert({
          where: { domain },
          update: {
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
          },
          create: {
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
          },
        });

        // Handle people separately to avoid conflicts
        if (companyData.P && companyData.P.length > 0) {
          for (const personData of companyData.P) {
            try {
              // Check if person already exists for this company
              const existingPerson = await prisma.person.findFirst({
                where: {
                  companyId: company.id,
                  name: personData.Name,
                },
              });

              if (!existingPerson) {
                await prisma.person.create({
                  data: {
                    name: personData.Name,
                    title: personData.Title || null,
                    companyId: company.id,
                  },
                });
              }
            } catch (personError) {
              console.warn(
                `Failed to create person ${personData.Name} for ${domain}:`,
                personError
              );
            }
          }
        }

        companyCount++;
      } catch (error) {
        console.warn(`Failed to upsert company ${domain}:`, error);
        companySkipped++;
      }
    }
    console.log(
      `✓ Processed ${companyCount} companies, skipped ${companySkipped}`
    );

    // Seed company technologies with better error handling
    console.log("Seeding company technologies...");
    let relationshipCount = 0;
    let relationshipSkipped = 0;
    let missingTech = new Set();
    let missingCompany = new Set();

    for (const [domain, data] of Object.entries(techData)) {
      const companyTechData = data as any;

      try {
        const company = await prisma.company.findUnique({ where: { domain } });
        if (!company) {
          missingCompany.add(domain);
          continue;
        }

        for (const tech of companyTechData.T || []) {
          try {
            const technology = await prisma.technology.findUnique({
              where: { name: tech.N },
            });

            if (!technology) {
              missingTech.add(tech.N);
              continue;
            }

            // Use upsert to handle existing relationships
            await prisma.companyTechnology.upsert({
              where: {
                companyId_technologyId: {
                  companyId: company.id,
                  technologyId: technology.id,
                },
              },
              update: {
                subdomain: companyTechData.SD || null,
                firstSeen: new Date(tech.FD),
                lastSeen: new Date(tech.LD),
              },
              create: {
                companyId: company.id,
                technologyId: technology.id,
                subdomain: companyTechData.SD || null,
                firstSeen: new Date(tech.FD),
                lastSeen: new Date(tech.LD),
              },
            });

            relationshipCount++;
          } catch (techError) {
            console.warn(
              `Failed to process tech relationship ${tech.N} for ${domain}:`,
              techError
            );
            relationshipSkipped++;
          }
        }
      } catch (error) {
        console.warn(
          `Failed to process company tech data for ${domain}:`,
          error
        );
        relationshipSkipped++;
      }
    }

    console.log(
      `✓ Processed ${relationshipCount} technology relationships, skipped ${relationshipSkipped}`
    );

    if (missingTech.size > 0) {
      console.warn(
        `⚠ Found ${missingTech.size} missing technologies:`,
        Array.from(missingTech).slice(0, 10)
      );
    }

    if (missingCompany.size > 0) {
      console.warn(
        `⚠ Found ${missingCompany.size} missing companies:`,
        Array.from(missingCompany).slice(0, 10)
      );
    }

    // Final statistics
    const finalCounts = await Promise.all([
      prisma.company.count(),
      prisma.technology.count(),
      prisma.person.count(),
      prisma.companyTechnology.count(),
    ]);

    console.log("\n=== FINAL DATABASE STATISTICS ===");
    console.log(`Companies: ${finalCounts[0]}`);
    console.log(`Technologies: ${finalCounts[1]}`);
    console.log(`People: ${finalCounts[2]}`);
    console.log(`Company-Technology Relationships: ${finalCounts[3]}`);
    console.log("\n✅ Seeding completed successfully!");
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error("Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    console.log("Disconnecting from database...");
    await prisma.$disconnect();
  });
