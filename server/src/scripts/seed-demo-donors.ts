
import dns from "node:dns";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";

import { connectDatabase } from "../config/database";

interface District {
  id: number;
  name: string;
  bn_name: string;
}

interface Upazila {
  id: number;
  district_id: number;
  name: string;
  bn_name: string;
}

interface Dataset<T> {
  data?: T[];
}

interface DemoDonor {
  demoId: string;
  name: string;
  email: string;
  bloodGroup: string;
  district: string;
  districtId: number;
  upazila: string;
  upazilaId: number;
  role: "donor";
  status: "active";
  isDemo: true;
  createdAt: Date;
  updatedAt: Date;
}

const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

const DONORS_PER_UPAZILA = 2;

function readDataset<T>(fileName: string): T[] {
  const filePath = path.resolve(process.cwd(), "data", fileName);

  const content: unknown = JSON.parse(
    fs.readFileSync(filePath, "utf-8"),
  );

  if (!Array.isArray(content)) {
    throw new Error(`${fileName} must contain an array.`);
  }

  const dataset = content[2] as Dataset<T> | undefined;

  if (!dataset || !Array.isArray(dataset.data)) {
    throw new Error(`Invalid dataset: ${fileName}`);
  }

  return dataset.data;
}

function generateDemoDonors(): DemoDonor[] {
  const districts = readDataset<District>("districts.json");
  const upazilas = readDataset<Upazila>("upazilas.json");

  if (districts.length !== 64) {
    throw new Error(
      `Expected 64 districts, found ${districts.length}.`,
    );
  }

  if (upazilas.length !== 495) {
    throw new Error(
      `Expected 495 upazilas, found ${upazilas.length}.`,
    );
  }

  const districtMap = new Map(
    districts.map((district) => [district.id, district]),
  );

  const donors: DemoDonor[] = [];
  let donorNumber = 0;

  for (const upazila of upazilas) {
    const district = districtMap.get(upazila.district_id);

    if (!district) {
      throw new Error(
        `District not found for upazila: ${upazila.name}`,
      );
    }

    for (
      let person = 0;
      person < DONORS_PER_UPAZILA;
      person += 1
    ) {
      const bloodGroup =
        BLOOD_GROUPS[donorNumber % BLOOD_GROUPS.length];

      if (!bloodGroup) {
        throw new Error("Blood group assignment failed.");
      }

      donorNumber += 1;

      const donorId = String(donorNumber).padStart(3, "0");
      const now = new Date();

      donors.push({
        demoId: `bd-demo-${upazila.id}-${person + 1}`,
        name: `Demo Donor ${donorId}`,
        email: `demo.donor.${donorId}@example.test`,
        bloodGroup,
        district: district.name,
        districtId: district.id,
        upazila: upazila.name,
        upazilaId: upazila.id,
        role: "donor",
        status: "active",
        isDemo: true,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  return donors;
}

async function main(): Promise<void> {
  const donors = generateDemoDonors();
  const shouldApply = process.argv.includes("--apply");

  console.info("\nROKTO-SETU DEMO DONOR SEED");
  console.info("--------------------------");
  console.info(`Districts: 64`);
  console.info(`Upazilas: 495`);
  console.info(`Donors per upazila: ${DONORS_PER_UPAZILA}`);
  console.info(`Generated demo donors: ${donors.length}`);
  console.info(`Target collection: demoDonors`);

  console.info("\nSample records:");

  for (const donor of donors.slice(0, 8)) {
    console.info(
      `${donor.name} | ${donor.district} | ${donor.upazila} | ${donor.bloodGroup}`,
    );
  }

  if (!shouldApply) {
    console.info("\nDRY RUN COMPLETE");
    console.info("Database changes: NONE");
    console.info(
      "Run with --apply only when you are ready to insert the records.",
    );
    return;
  }

  dns.setServers(["8.8.8.8", "8.8.4.4"]);

  try {
    await connectDatabase();

    const database = mongoose.connection.db;

    if (!database) {
      throw new Error("MongoDB database connection is unavailable.");
    }

    const collection = database.collection("demoDonors");

    await collection.createIndex(
      { demoId: 1 },
      { unique: true },
    );

    const operations = donors.map((donor) => ({
      updateOne: {
        filter: { demoId: donor.demoId },
        update: {
          $setOnInsert: donor,
        },
        upsert: true,
      },
    }));

    const result = await collection.bulkWrite(
      operations,
      { ordered: false },
    );

    console.info("\nSEED RESULT");
    console.info("-----------");
    console.info(`New records inserted: ${result.upsertedCount}`);
    console.info(`Existing records matched: ${result.matchedCount}`);
    console.info(`Total records processed: ${donors.length}`);
    console.info("Collection: demoDonors");
    console.info("Better Auth user collection: untouched");
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("\nDemo donor seed failed:", error);
  process.exitCode = 1;
});
