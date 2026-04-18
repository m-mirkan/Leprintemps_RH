import cron from 'node-cron';
import Planning from '../models/Planning';

// ─────────────────────────────────────────────────────────
// AUTO GO-LIVE CRON
// Runs every minute to check if any planning's shift window has started.
// If now >= shiftStart and now < shiftEnd → promote to LIVE.
//
// This replaces the hardcoded 6am approach.
// Each planning has its own shiftStart/shiftEnd so it goes live precisely.
// ─────────────────────────────────────────────────────────
export const startPlanningCron = () => {

  // Run every minute
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();

      // Check yesterday and today's plannings (covers overnight shifts)
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);

      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);

      // Fetch DRAFT/PUBLISHED plannings from yesterday and today
      const candidates = await Planning.find({
        status: { $in: ['DRAFT', 'PUBLISHED'] },
        date: { $gte: yesterday, $lt: tomorrow },
      });

      let activated = 0;
      for (const plan of candidates) {
        // Parse shift window
        const [startH, startM] = plan.shiftStart.split(':').map(Number);
        const [endH, endM] = plan.shiftEnd.split(':').map(Number);

        const shiftStart = new Date(plan.date);
        shiftStart.setHours(startH, startM, 0, 0);

        let shiftEnd = new Date(plan.date);
        shiftEnd.setHours(endH, endM, 0, 0);
        if (shiftEnd <= shiftStart) shiftEnd.setDate(shiftEnd.getDate() + 1); // overnight

        if (now >= shiftStart && now < shiftEnd) {
          await Planning.findByIdAndUpdate(plan._id, { status: 'LIVE' });
          activated++;
        }
      }

      if (activated > 0) {
        console.log(`[CRON] ✅ ${activated} planning(s) promoted to LIVE at ${now.toTimeString().slice(0,5)}`);
      }
    } catch (error: any) {
      console.error('[CRON] ❌ Auto-live failed:', error.message);
    }
  }, {
    timezone: 'Africa/Algiers',
  });

  console.log('[CRON] Planning auto-live scheduler started (runs every minute, Africa/Algiers)');
};