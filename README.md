![Uploading image.png…]()
# My Tasks

A small, original multi-service task planner starter. It was created independently and does not include or copy files from the surrounding workspace.

## What is included

- **Web**: browser interface at `http://localhost:8080`
- **API**: creates, lists, and completes tasks
- **Reminder worker**: periodically finds due, incomplete tasks and records reminders
- **PostgreSQL**: stores tasks and reminders in a Docker volume

The web server forwards `/api` requests to the API service, so the browser only needs one local URL.

## Run it

Install Docker Desktop, then from this folder run:

```sh
docker compose up --build
```

Open [http://localhost:8080](http://localhost:8080). Create a task and optionally set a due date. When it becomes due, the worker records a reminder and the page displays it. The worker also writes reminders to its container logs.

To stop the services, press `Ctrl+C`, then run:

```sh
docker compose down
```

To delete the local demo database as well, run `docker compose down --volumes`.

## Run API validation tests

The API tests use Node's built-in test runner and need no installed packages:

```sh
node --test api/test/*.test.js
```

## Notes

- This is a learning starter, not a production deployment. It has no login, public internet exposure, or production secrets.
- The database credentials in `compose.yaml` are local-demo defaults only. Change them before using this beyond a local machine.
- All service source is plain JavaScript. The API and worker use the `pg` package; Docker installs it during the build.
