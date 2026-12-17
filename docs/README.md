# Engineering Documentation

This directory contains the technical documentation for English Word Trainer.

## Start here

| Document | What it covers |
|---|---|
| [System Architecture](./ARCHITECTURE.md) | System context, runtime topology, C4 container and component views |
| [Data Flow](./DATA_FLOW.md) | How learning data, audio, images and subtitles move through the application |
| [Sequence Diagrams](./SEQUENCE_DIAGRAMS.md) | Step-by-step interactions for the main user workflows |
| [API Reference](./API.md) | Current FastAPI endpoints, request formats, responses and error cases |
| [Test Strategy](./TEST_STRATEGY.md) | Existing automated tests, coverage priorities and QA roadmap |
| [Course State Architecture](./COURSE_STATE_ARCHITECTURE.md) | Study-language isolation and browser persistence |
| [Learning Algorithm](./LEARNING_ALGORITHM.md) | Vocabulary states, spaced-repetition intervals and acceptance criteria |

## Recommended reading order for QA

1. Read [System Architecture](./ARCHITECTURE.md) to understand the application boundaries.
2. Follow [Data Flow](./DATA_FLOW.md) to see where data is created, processed and stored.
3. Read [API Reference](./API.md) before testing backend endpoints.
4. Use [Sequence Diagrams](./SEQUENCE_DIAGRAMS.md) to derive positive, negative and boundary test cases.
5. Use [Test Strategy](./TEST_STRATEGY.md) to prioritize automation.

## Scope and accuracy

These documents describe the implementation inspected on branch `feature/audition-mode`. They distinguish implemented behavior from proposals.

Supabase authentication, a server-side database, RabbitMQ, background workers, Docker deployment and CI pipelines are **not described as implemented features** because they were not identified in the inspected application structure.

Update the relevant document whenever the implementation changes. If a diagram and the code disagree, verify the code and update the diagram.
