
import fs from "node:fs";
import path from "node:path";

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
    throw new Error(`Invalid dataset structure: ${fileName}`);
  }

  return dataset.data;
}

function previewDemoDonors(): void {
  const districts = readDataset<District>("districts.json");
  const upazilas = readDataset<Upazila>("upazilas.json");

  if (districts.length !== 64) {
    throw new Error(`Expected 64 districts, found ${districts.length}.`);
  }

  if (upazilas.length !== 495) {
    throw new Error(`Expected 495 upazilas, found ${upazilas.length}.`);
  }

  const districtIds = new Set(districts.map((district) => district.id));
  const upazilaIds = new Set(upazilas.map((upazila) => upazila.id));

  if (districtIds.size !== districts.length) {
    throw new Error("Duplicate district IDs detected.");
  }

  if (upazilaIds.size !== upazilas.length) {
    throw new Error("Duplicate upazila IDs detected.");
  }

  const invalidUpazilas = upazilas.filter(
    (upazila) => !districtIds.has(upazila.district_id),
  );

  if (invalidUpazilas.length > 0) {
    throw new Error(
      `${invalidUpazilas.length} upazilas have invalid district references.`,
    );
  }

  const bloodGroupCounts: Record<string, number> = {};

  for (const group of BLOOD_GROUPS) {
    bloodGroupCounts[group] = 0;
  }

  const samples: Array<{
    name: string;
    district: string;
    upazila: string;
    bloodGroup: string;
  }> = [];

  const districtMap = new Map(
    districts.map((district) => [district.id, district]),
  );

  let donorNumber = 0;

  for (const upazila of upazilas) {
    const district = districtMap.get(upazila.district_id);

    if (!district) {
      throw new Error(`District not found for ${upazila.name}.`);
    }

    for (let person = 0; person < 2; person += 1) {
      const group = BLOOD_GROUPS[donorNumber % BLOOD_GROUPS.length];

      if (!group) {
        throw new Error("Blood group assignment failed.");
      }

      donorNumber += 1;
      bloodGroupCounts[group] = (bloodGroupCounts[group] ?? 0) + 1;

      if (samples.length < 10) {
        samples.push({
          name: `Demo Donor ${String(donorNumber).padStart(3, "0")}`,
          district: district.name,
          upazila: upazila.name,
          bloodGroup: group,
        });
      }
    }
  }

  console.log("\n========== ROKTO-SETU DEMO DATA PREVIEW ==========\n");

  console.log("Districts:", districts.length);
  console.log("Upazilas:", upazilas.length);
  console.log("Donors per upazila: 2");
  console.log("Expected demo donors:", donorNumber);

  console.log("\nBlood group distribution:");

  console.table(bloodGroupCounts);

  console.log("\nSample demo donors:");

  console.table(samples);

  console.log("\nDataset relationship validation: PASSED");
  console.log("Database changes: NONE");
  console.log("\n==================================================\n");
}

try {
  previewDemoDonors();
} catch (error) {
  console.error("Demo donor preview failed:", error);
  process.exitCode = 1;
}
