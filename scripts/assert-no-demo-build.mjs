// Feature 026 (R2, FR-010): a deploy build must never carry the demo flag.
if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
  console.error("Refusing to build for deploy with NEXT_PUBLIC_DEMO_MODE=true. Unset it and build again.");
  process.exit(1);
}
