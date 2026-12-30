# PaperTrail — Document Order Tracking System

PaperTrail is a full-stack application that helps an operations team manage document orders, monitor service deadlines, identify delayed orders and prioritize daily work. It also provides a customer-facing tracking page.

## Tech Stack

- Frontend: React, TypeScript, Vite, Tailwind CSS
- Backend: NestJS, TypeScript
- Database: SQLite
- ORM: Prisma
- Testing: Jest and Supertest

## Getting Started

Prerequisites: Node.js 22 and npm.

After cloning the repository, run the following commands from the project root:

```bash
npm run setup
npm run dev
npm test
```

Run the test command in a separate terminal while the application is running, or after stopping the development servers.

- Frontend: http://localhost:5173
- Backend: http://localhost:3000/api

The setup command installs dependencies, creates the environment configuration, applies database migrations and imports the sample orders.

## Features

- Operations dashboard with order counts and SLA indicators.
- Filtering by order stage and deadline risk.
- Search by order reference or customer name.
- Working-day deadline calculations.
- Server-side validation of order transitions.
- Hold and resume functionality.
- Transactional order history with operator name and timestamp.
- Customer tracking using order reference and email.
- Explainable daily priority queue.
- Automated unit and API integration tests.

## Architecture

```text
React Frontend
      |
   REST API
      |
NestJS Controllers
      |
Business Logic / Services
      |
   Prisma ORM
      |
 SQLite Database
```

The backend separates HTTP request handling, business logic, validation and database access. SLA calculations and priority ranking are implemented as separate utility functions to make them easier to test and modify.

Order updates and history records are written within a single database transaction. If either operation fails, both changes are rolled back.

## Business Rules and Assumptions

| Scenario | Decision |
|---|---|
| Working days | Monday to Friday, ignoring public holidays |
| SLA start | First working day after receipt |
| Weekend receipt | Counting begins on the following Monday |
| On-hold orders | SLA continues while the order is on hold |
| Delivered orders | Excluded from late and at-risk classifications |
| At-risk orders | Due today or within the next two working days |
| Stage transitions | Only the next stage is permitted |
| Resume from hold | Returns to the previous stage |
| Customer deadline | Influences priority but does not change the SLA |
| Duplicate-looking orders | Preserved because their references are different |
| Inconsistent email formatting | Trimmed and converted to lowercase |
| Missing imported hold reason | Preserved and flagged for review |
| New hold requests | Require a non-empty reason |
| Imported order history | No historical events are invented |
| Date handling | Business dates use UTC to avoid timezone inconsistencies |

The application uses 11 January 2027 as its reference date. This can be changed through `APP_TODAY` in `backend/.env`.

Stage dates and newly recorded history timestamps use the simulated application date. Database metadata such as creation and update timestamps uses the actual system clock.

## Part 2 — Daily Priority Queue

The priority queue helps the operations lead decide which orders to work on first.

I exclude delivered orders and separate on-hold orders into a blocked-orders section. For every actionable order, I calculate an effective deadline using the earlier of its SLA due date and the customer's needed-by date.

Orders are sorted by effective deadline, followed by SLA deadline, receipt date and order reference. The first ten orders are recommended, with a short explanation for each recommendation.

This approach balances operational commitments with customer urgency while remaining transparent and easy to modify.

One limitation is that it assumes all actionable orders require similar effort. An older overdue order might require several hours, while several newer orders could be completed quickly. It could also delay a blocked order that only needs a short customer phone call.

Before extending the solution, I would ask the operations lead which stages require active work, how long each action normally takes and whether resolving blocked orders should be included in the daily work allocation.

## Customer Privacy

The customer tracking endpoint requires both the order reference and registered email address.

It returns only customer-facing status information and the target completion date. Internal hold reasons, employee names, customer email addresses and audit history are excluded from the response.

The operations portal intentionally does not implement authentication because it is outside the assignment scope. Production deployment would require authentication, authorization and rate limiting.

## Automated Tests

The application includes 31 passing automated tests.

| Test category | Passed |
|---|---:|
| SLA and working-day calculations | 13 |
| Priority queue | 7 |
| API integration | 11 |
| Total | 31 |

The tests cover weekend handling, SLA boundaries, delivered orders, priority ranking, invalid stage transitions, mandatory hold reasons, hold/resume behavior, history recording and customer response privacy.

Integration tests use a separate temporary SQLite database to avoid modifying the application data.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/orders` | List and filter orders |
| GET | `/api/orders/summary` | Dashboard statistics |
| GET | `/api/orders/priorities` | Daily priority queue |
| GET | `/api/orders/:reference` | Order details |
| GET | `/api/orders/:reference/history` | Order history |
| POST | `/api/orders/:reference/advance` | Advance to the next stage |
| POST | `/api/orders/:reference/hold` | Place an order on hold |
| POST | `/api/orders/:reference/resume` | Resume an order |
| POST | `/api/track` | Customer tracking |

## Learning a New Tool — NestJS

NestJS was the new framework explored during this assignment.

I learned how modules, controllers, services, dependency injection and DTO validation work by implementing the order management APIs.

Initially, understanding how providers were registered and shared between modules was unfamiliar. The Prisma module helped me understand how a database service can be exported and injected into other services.

I also encountered a compatibility issue between Jest and the installed NestJS configuration package. I simplified environment configuration using dotenv, which resolved the issue and allowed the integration tests to run successfully.

## AI Usage

I used ChatGPT to assist with project planning, code generation, debugging, test cases and documentation.

I verified the generated implementation by running database migrations, checking API responses, testing the frontend and executing automated tests.

One issue was an AI-generated Prisma relation declaration that used multiple lines and failed schema validation. I corrected the declaration using the Prisma validation error and successfully applied the migration.

Another issue was an ES Module compatibility error involving the configuration package and Jest. I replaced the unnecessary configuration dependency with dotenv and verified the fix by rerunning the tests.

## Limitations and Future Improvements

- Add authentication and role-based authorization for operations staff.
- Add rate limiting to customer tracking.
- Consider order effort and stage-specific actionability in prioritization.
- Add pagination and database-level filtering for larger datasets.
- Add frontend automated tests and continuous integration.
- Deploy the application using production-ready infrastructure.

## Time Spent

Approximately [enter actual development time] hours, including implementation, debugging, testing and documentation.