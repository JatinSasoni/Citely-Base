import * as Sentry from "@sentry/node";
import { prisma } from "./lib/prisma.js";
import { Worker } from "bullmq";
import { redis, type EmailJob, type IngestJob } from "./lib/queue.js";
import { ingestDocument } from "./ingest/ingestDocument.js";
import { sendEmailNow } from "./lib/email.js";

const worker = new Worker<IngestJob>("ingest", (job) => ingestDocument(job.data.documentId), {
  connection: redis,
  concurrency: 2,
});

const emailWorker = new Worker<EmailJob>("email", (job) => sendEmailNow(job.data), {
  connection: redis,
  concurrency: 5,
});

emailWorker.on("completed", (job) => console.log(`Email ${job.id} sent to ${job.data.to}`));
emailWorker.on("failed", (job, error) => {
  console.log(`Email ${job?.id} attempt ${job?.attemptsMade} failed: ${error.message}`);

  // Report only after the LAST attempt: earlier failures may still succeed on retry.
  if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
    Sentry.captureException(error, { tags: { queue: "email" }, extra: { jobId: job.id } });
  }
});

// After the LAST attempt fails, record a readable reason on the document
worker.on("failed", async (job, error) => {
  if (!job) return;
  const attempts = job.opts.attempts ?? 1;
  const unrecoverable = error.name === "UnrecoverableError";
  console.log(`Job ${job.id} attempt ${job.attemptsMade}/${attempts} failed: ${error.message}`);

  if (job.attemptsMade < attempts && !unrecoverable) return;
  if (!unrecoverable) {
    // a bad file is the user's problem; failing after every retry is ours
    Sentry.captureException(error, {
      tags: { queue: "ingest" },
      extra: { jobId: job.id, documentId: job.data.documentId },
    });
  }

  await prisma.document.updateMany({
    where: { id: job.data.documentId },
    data: {
      status: "FAILED",
      error: unrecoverable
        ? error.message
        : "Processing failed after several attempts. Try again in a few minutes.",
    },
  });
});

worker.on("completed", (job) => console.log(`Job ${job.id} done: document ${job.data.documentId}`));

worker.on("ready", () => console.log("Worker ready, waiting for ingest jobs"));
emailWorker.on("ready", () => console.log("Email worker ready, waiting for email jobs"));

// Docker sends SIGTERM on stop: finish the current job, then exit.
async function shutdown() {
  await Promise.all([worker.close(), emailWorker.close()]);
  await prisma.$disconnect();
  await Sentry.close(2000);
  process.exit(0);
}
process.on("SIGTERM", () => void shutdown());
process.on("SIGINT", () => void shutdown());
