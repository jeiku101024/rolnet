// Feature 026 (R2, FR-010): a deploy build must never carry the demo flag.
if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
  console.error("Refusing to build for deploy with NEXT_PUBLIC_DEMO_MODE=true. Unset it and build again.");
  process.exit(1);
}

// Feature 035: the super admin settings are server-only secrets. A NEXT_PUBLIC_ name would ship them to browsers.
const exposed = Object.keys(process.env).filter((name) => name.startsWith("NEXT_PUBLIC_SUPERADMIN_"));
if (exposed.length > 0) {
  console.error(`Refusing to build: ${exposed.join(", ")} would be exposed to browsers. Rename without the NEXT_PUBLIC_ prefix.`);
  process.exit(1);
}
