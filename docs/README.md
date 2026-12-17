# Technical Documentation

This folder contains the technical documentation for English Word Trainer.

## Documents

| Document | Purpose |
|---|---|
| [Architecture](./ARCHITECTURE.md) | System overview, boundaries, components and C4 context |
| [Frontend and Backend](./FRONTEND_BACKEND.md) | Responsibilities and implementation details of each application part |
| [Data Flow](./DATA_FLOW.md) | Where data comes from, where it is processed and where it is stored |
| [Sequence Diagrams](./SEQUENCE_DIAGRAMS.md) | Step-by-step interactions for the main user flows |
| [API Reference](./API.md) | Local FastAPI endpoints, requests, responses and errors |
| [Test Strategy](./TEST_STRATEGY.md) | Overall quality approach, test levels and automation strategy |
| [Test Plan](./TEST_PLAN.md) | Scope, environment, test scenarios, priorities and exit criteria |
| [Course State Architecture](./COURSE_STATE_ARCHITECTURE.md) | Browser storage keys and language-specific progress model |
| [Learning Algorithm](./LEARNING_ALGORITHM.md) | Learning-card progression and review behavior |

## Editable diagrams

- [System architecture overview](./diagrams/system-architecture.drawio)
- [Data flow diagrams](./diagrams/data-flows.drawio)

Open `.drawio` files with [diagrams.net](https://app.diagrams.net/).

## Documentation conventions

- Documentation is written in English.
- The documents describe the current implementation, not planned infrastructure.
- Future ideas such as Supabase, PostgreSQL, RabbitMQ, Docker deployment and CI/CD must be labeled as planned until implemented.
- When code changes, update the relevant document in the same change.
