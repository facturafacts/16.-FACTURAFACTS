/**
 * 🧠 PURE LOGIC - Task Generator & Finance Calc
 * 
 * This function takes Data (Subs, Clients, Expenses) and Context (Date)
 * and returns the List of Tasks and Projected Cash Flow.
 * 
 * It does NOT know about Google Sheets.
 */

function generateTasks(subscriptions, clients, targetDate) {
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const currentPeriod = `${monthNames[targetDate.getMonth()]} ${targetDate.getFullYear()}`;
  
  // Deadline is 17th
  const deadline = new Date(targetDate.getFullYear(), targetDate.getMonth(), 17).toISOString().split('T')[0];

  const tasks = [];
  const logs = [];

  logs.push(`CONTEXT: Generating for ${currentPeriod}`);

  subscriptions.forEach(sub => {
    // 1. Active Check
    // Normalize Status to handle "active", "Active", "ACTIVE"
    const status = String(sub.STATUS || '').trim().toLowerCase();
    if (status !== 'active') {
      // Silent skip for Inactive to avoid log spam on 900 rows
      return;
    }

    // 2. Frequency Check
    // Normalize Freq to handle "Monthly", "Annual", etc.
    const freq = String(sub.FREQUENCY || '').trim().toLowerCase();
    let shouldRun = false;
    
    if (freq === 'monthly') {
      shouldRun = true;
    } else if (freq === 'annual' || freq === 'yearly') {
      const nextDue = String(sub.NEXT_DUE || '').trim();
      // Simple string match for now. TODO: Parse Date properly if needed.
      if (nextDue.toLowerCase() === currentPeriod.toLowerCase()) {
        shouldRun = true;
      } else {
        // logs.push(`SKIP: ${sub.SUB_ID} (Yearly) due in ${nextDue}, not ${currentPeriod}`);
      }
    }

    if (!shouldRun) return;

    // 3. Lookup Client Name
    const client = clients.find(c => c.ID === sub.CLIENT_ID);
    const clientName = client ? client['Legal Name'] : (sub.LEGAL_NAME || "Unknown Client");

    // 4. Build Task Object
    // Mapping Spanish Headers to Standard Step Keys
    const task = {
      ID: `D-${currentPeriod.replace(' ', '')}-${sub.SUB_ID}`,
      TYPE: "Monthly",
      CLIENT: clientName,
      PERIOD: currentPeriod,
      DEADLINE: deadline,
      DELEGATE: sub.LEAD_STAFF,
      BILLED: sub.FEE,
      STEPS: {
        INF: sub.INFORMACION == 1 || sub.INFORMACION === '1',
        DET: sub.DETERMINACION == 1 || sub.DETERMINACION === '1',
        POL: sub.POLIZAS == 1 || sub.POLIZAS === '1',
        DRV: sub.DRIVE == 1 || sub.DRIVE === '1',
        FAC: sub.FACTURA == 1 || sub.FACTURA === '1',
        PAG: sub.PAGO == 1 || sub.PAGO === '1'
      }
    };

    tasks.push(task);
    logs.push(`CREATE: Task for ${clientName} (${sub.SERVICE})`);
  });

  return { tasks, logs };
}

function calculateProjectedExpenses(fixedExpenses, targetDate) {
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const currentMonthShort = monthNames[targetDate.getMonth()];
  
  let total = 0;
  const breakdown = [];

  fixedExpenses.forEach(exp => {
    const expMonth = String(exp.MONTH || '').trim(); // "Jan", "Feb", or ""
    
    let shouldInclude = false;
    if (expMonth === '') {
      shouldInclude = true; // Monthly recurring
    } else if (expMonth.toLowerCase().includes(currentMonthShort.toLowerCase())) {
      shouldInclude = true; // Matches specific month
    }

    if (shouldInclude) {
      const amount = parseFloat(String(exp.AMOUNT || '0').replace(/[^0-9.-]+/g, ""));
      total += amount;
      breakdown.push({ desc: exp.DESC, amount: amount });
    }
  });

  return { total, breakdown };
}

module.exports = { generateTasks, calculateProjectedExpenses };
