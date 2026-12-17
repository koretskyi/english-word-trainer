# Project documentation

This directory documents the current implementation of English Word Trainer on branch `feature/audition-mode`.

## Documents

| Document | Purpose |
|---|---|
| [Architecture](./ARCHITECTURE.md) | C4-style system, container and component views |
| [Data flow](./DATA_FLOW.md) | Where application data comes from, where it is processed and stored |
| [Sequence diagrams](./SEQUENCE_DIAGRAMS.md) | Step-by-step interactions for key user flows |
| [API reference](./API.md) | Current FastAPI endpoints, request formats and responses |
| [Test strategy](./TEST_STRATEGY.md) | Existing automated tests and recommended QA coverage |
| [Course state architecture](./COURSE_STATE_ARCHITECTURE.md) | Per-language state isolation and persistence |
| [Learning algorithm](./LEARNING_ALGORITHM.md) | Spaced-repetition and learning-state details |

## Scope and accuracy

These documents describe the code inspected on `feature/audition-mode`. They distinguish implemented behavior from recommendations and future architecture. Supabase, a server database, authentication, RabbitMQ, background workers, Docker deployment and CI pipelines are **not documented as implemented features** because they are not present in the inspected application structure.

When implementation changes, update the relevant document in the same pull request.
