import fs from "node:fs";

const contents = fs.readFileSync(".env.local", "utf8");

const line = contents
  .split(/\r?\n/)
  .find((item) => item.startsWith("MONGODB_URI="));

if (!line) {
  console.log("MONGODB_URI missing");
  process.exit(0);
}

const value = line
  .slice("MONGODB_URI=".length)
  .trim()
  .replace(/^["']|["']$/g, "");

console.log("MONGODB_URI exists: yes");
console.log("Protocol:", value.split("://")[0] || "unknown");
console.log("Uses SRV:", value.startsWith("mongodb+srv://"));
console.log("Contains credentials:", value.includes("@"));
console.log("Contains query options:", value.includes("?"));