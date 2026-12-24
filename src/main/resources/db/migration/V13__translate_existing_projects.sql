-- English texts for the projects published when the site got a language switch.
-- Only fills empty fields. On an empty database it does nothing. Later changes are made in the admin form.

update project set
    summary_en = 'Car rental with Spring Boot and React, self-hosted on a Raspberry Pi 5 with Docker, GitHub Actions and Cloudflare Tunnel.',
    description_en = 'A school project that got to live on. The backend is Spring Boot with MySQL, the frontend is React with Vite, and everything runs in Docker on a Raspberry Pi 5 at home.

Every push to main is built and tested in GitHub Actions, and the images are pushed to GHCR. Watchtower on the Pi pulls the new version. The site is reached through a Cloudflare Tunnel, so no ports are open in the router.

Log in with demo123 / demo123 and book a car. The cars still live in the database.'
where slug = 'kson-rental' and summary_en = '';

update project set
    summary_en = 'This site. A Spring Boot API with hexagonal architecture and a React frontend with live status from the homelab.',
    description_en = 'The backend is Java 25 and Spring Boot 4 with hexagonal architecture, Postgres and Flyway. ArchUnit keeps the layers apart and Testcontainers runs the tests against a real database.

The frontend is React and TypeScript. The map and the machine cards fetch status from Glances and Home Assistant through the API, and the deploy timeline reads GitHub Actions.

Large parts were built with local AI models, aider and Ollama, from detailed task files.'
where slug = 'kson-nu' and summary_en = '';

update project set
    summary_en = 'A searchable collection of commands for Git, Docker, Linux, vi and more. Search for what you want to do, fill in the fields and copy. You can also practise commands from memory, follow workflows step by step and add your own.',
    description_en = 'I often forgot commands I needed and looked up the same things over and over. Command Vault gathers them in one place, and you search for what you want to do, such as "undo commit", instead of the name of the command.

The app has almost 500 commands across eleven technologies. Whatever changes from one time to the next, such as a file name or a container, is a field you fill in before copying. Dangerous commands have a warning that explains what can go wrong.

In practice mode you get a task and write the command from memory. The ones you get wrong come back more often. There are also workflows that show common ways of working step by step, for example how to resolve a merge conflict.

The API is built in ASP.NET Core with EF Core and SQLite, and the site in React and TypeScript. Everything runs in Docker on my Raspberry Pi, with a daily backup of the database. Tests and builds run automatically in GitHub Actions.

The project is built with AI as a tool. The idea and the decisions are mine. Claude wrote the code in small pull requests, which I reviewed, tested and merged.

The goal was to get a tool I use every day and at the same time become better at code review.'
where slug = 'command-vault' and summary_en = '';

update project set
    summary_en = 'A speed dial start page with weather from SMHI, built almost entirely by local AI models.',
    description_en = 'An exercise in directing local models. Almost all of the code is written by qwen3-coder and gemma4 through aider and Ollama, one task at a time, while I plan and review.

The page has quick links, search and a weather widget that reads the open API of SMHI, the Swedish weather service. (The widget is currently in legacy.)
Instead there is a settings menu to the right (themes, greeting and more), a notepad at the bottom left and also recently closed tabs down to the left.'
where slug = 'startsida-lokal-ai' and summary_en = '';

update project set
    summary_en = 'School assignment: a Web API that we rebuild in stages.',
    description_en = 'We started with a monolith, then rebuilt it into clean architecture. After that we added Swagger, Fluent API, validation, documentation, pagination and versioning, and now we are also adding logging at different levels.'
where slug = 'movieapi' and summary_en = '';
