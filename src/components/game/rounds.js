// "Ship It" content: five everyday feature requests. Each layer offers one sound choice and one that
// breaks in production; `why` is what the visitor sees when the request fails at that layer.
export const LAYERS = [
  { id: "ui", label: "UI", tech: "React" },
  { id: "api", label: "API", tech: "REST route" },
  { id: "server", label: "Server", tech: "Node.js" },
  { id: "db", label: "Database", tech: "SQL Server" },
];

const ok = (label) => ({ label, ok: true });
const bad = (label, why) => ({ label, ok: false, why });

export const ROUNDS = [
  {
    ticket: "Customers can't see their order history",
    detail: "Each signed-in customer should see their own past orders.",
    pieces: {
      ui: [ok("<OrderHistory /> loads /api/orders"), bad("Hard-code 3 sample orders", "Every customer sees the same fake orders.")],
      api: [ok("GET /api/orders for the signed-in user"), bad("GET /api/orders?all=true", "It returns everyone's orders. That's a data leak.")],
      server: [
        ok("Read the user ID from the session"),
        bad("Trust the userId the browser sends", "Anyone can change the userId and read another customer's orders."),
      ],
      db: [
        ok("SELECT … WHERE customer_id = @id"),
        bad("SELECT * FROM orders", "It loads the whole table on every request and times out at 2 million rows."),
      ],
    },
  },
  {
    ticket: "The product page takes 8 seconds to load",
    detail: "Make it fast without breaking anything.",
    pieces: {
      ui: [ok("Show a skeleton while data loads"), bad("Block the page until everything arrives", "Visitors stare at a blank page and leave.")],
      api: [ok("Cache the response for 60 seconds"), bad("Retry automatically on timeout", "Retries triple the load on a server that's already slow.")],
      server: [
        ok("Fetch price and stock in parallel"),
        bad("Fetch the 40 products one by one", "40 calls in a row (the N+1 problem). Still 8 seconds."),
      ],
      db: [
        ok("Add an index on product_id"),
        bad("Upgrade the database server's RAM", "Without an index the query still scans every row. Costs more, still slow."),
      ],
    },
  },
  {
    ticket: "Users need to sign in",
    detail: "Email and password login, done safely.",
    pieces: {
      ui: [ok("Login form with a masked password field"), bad("Remember the password in localStorage", "Any script on the page can read it.")],
      api: [ok("POST /api/login over HTTPS"), bad("GET /api/login?password=…", "Passwords in URLs end up in logs and browser history.")],
      server: [ok("Check against a bcrypt hash"), bad("Compare with the stored plain-text password", "One breach exposes every account.")],
      db: [
        ok("Parameterized query for the email"),
        bad("Build the SQL by joining strings", "SQL injection: typing ' OR 1=1 -- signs in as anyone."),
      ],
    },
  },
  {
    ticket: "Export this month's report to Excel",
    detail: "It's 500,000 rows. Finance needs it today.",
    pieces: {
      ui: [ok("Show progress, then a download link"), bad("Freeze the page until the file is ready", "The tab locks up for 2 minutes. Users think it crashed.")],
      api: [ok("POST /api/reports returns a job ID"), bad("One request that waits for the whole file", "The request times out after 30 seconds. No file.")],
      server: [ok("Stream rows into the file in batches"), bad("Load every row into memory first", "500,000 rows in memory and the server runs out of RAM.")],
      db: [
        ok("Filter the month in the SQL query"),
        bad("Load all rows, filter in JavaScript", "Years of data cross the network just to be thrown away."),
      ],
    },
  },
  {
    ticket: "Add an \"Ask AI\" button that summarizes a ticket",
    detail: "Useful, fast, and it mustn't blow the AI budget.",
    pieces: {
      ui: [ok("Stream the answer as it's written"), bad("Spinner for 20 seconds, then the answer", "No feedback for 20 seconds. Users click away.")],
      api: [
        ok("Call the AI model from the server"),
        bad("Call the AI model from the browser with the key", "The API key ships to every visitor. Someone will run up your bill."),
      ],
      server: [
        ok("Send only the ticket text, trimmed"),
        bad("Send the whole database as context", "Huge prompts: slow, expensive, and they leak unrelated data."),
      ],
      db: [ok("Save the summary so it's made once"), bad("Regenerate it on every page view", "You pay for the same summary every time someone opens the ticket.")],
    },
  },
];

// A playful title for the report card, from mistakes and total time.
export function rank(fails, seconds) {
  if (fails === 0 && seconds <= 90) return "Staff engineer";
  if (fails <= 1) return "Senior engineer";
  if (fails <= 3) return "Mid-level engineer";
  return "Rising engineer";
}
