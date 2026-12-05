import { connectedMailbox, syncInbox } from "@/lib/gmail";
import { processNewEmails, schedulePendingEmailPickups } from "@/lib/email-automation";

const intervalMs = 60_000;

export function startGmailAutomationWorker() {
  const globalState = globalThis as typeof globalThis & { projectCourierMailWorker?: boolean };
  if (globalState.projectCourierMailWorker) return;
  globalState.projectCourierMailWorker = true;

  const schedule = (delay: number) => setTimeout(run, delay);
  const run = async () => {
    try {
      const status = await connectedMailbox(); // Also establishes the MongoDB connection.
      // Pickup scheduling must keep retrying even when a Gmail sync fails.
      const pendingBeforeInbox = await schedulePendingEmailPickups();
      if (status.connected) {
        await syncInbox();
        const result = await processNewEmails();
        const scheduling = await schedulePendingEmailPickups();
        if (result.processed || scheduling.scheduled || pendingBeforeInbox.scheduled) console.info("ProjectCourier Gmail automation completed inbox and pending pickup work.", { ...result, pendingPickupScheduling: { ...scheduling, scheduled: scheduling.scheduled + pendingBeforeInbox.scheduled } });
      } else if (pendingBeforeInbox.scheduled) {
        console.info("ProjectCourier scheduled pending pickups while Gmail is disconnected.", pendingBeforeInbox);
      }
    } catch (error) {
      console.error("ProjectCourier Gmail automation poll failed.", error instanceof Error ? error.message : "Unknown error");
    } finally {
      schedule(intervalMs);
    }
  };

  schedule(10_000);
}
