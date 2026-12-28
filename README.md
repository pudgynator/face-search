# Face Search

A web app that stores a collection of photos of people and lets you upload a picture to find every photo in the collection that contains the same face.

**Live demo:** https://face-search.mariadobrydnyk.com

The demo is private. Ask me for the login. The app sleeps when nobody is using it, so the first page after logging in can take up to a minute to load.

## Features

- Add photos to a shared collection, several at a time
- Search by face: choose or drop a photo, and the matching photos come back ranked by similarity
- Adjust the minimum similarity with a slider, without running the search again
- Show every photo with its score, or only the matches above the threshold
- Photos with several people are found through any of the faces in them
- Tilted faces that the detector misses are retried with the photo rotated

## How it works

1. Every photo added to the collection is scanned for faces.
2. Each face is turned into an *embedding*: a list of 512 numbers that describes it.
3. When you upload a photo to search, its face is embedded the same way.
4. The database compares that embedding with the stored ones and returns each photo's best similarity score.

Two photos of the same person produce embeddings with a high cosine similarity (about 0.6–0.8 in a small test), while different people score below about 0.25. The default threshold is 0.4.

## Tech stack

| Part | Technology |
| --- | --- |
| Web app | Next.js, React, TypeScript, Tailwind CSS |
| Face service | Python, FastAPI |
| Face detection | MTCNN |
| Face embeddings | [EdgeFace](https://github.com/otroshi/edgeface) (`edgeface_s_gamma_05`), PyTorch |
| Database | PostgreSQL with pgvector |
| Photo storage | Local folder in development, Cloudflare R2 in production |
| Hosting | Cloudflare Workers and Containers, Neon (Postgres) |

## Architecture

```
Browser
   |
Cloudflare Worker        login, starts the container on demand
   |
Container                sleeps after 10 idle minutes
   |-- Next.js app       pages and API routes
   |-- Face service      FastAPI + EdgeFace, reached at 127.0.0.1:8000
   |
   |-- Neon Postgres     photo records and face embeddings (pgvector)
   |-- Cloudflare R2     photo files
```

The Worker checks the login before anything else, so visitors who are not logged in never wake the container.

## Project structure

```
face-search/
  db/
    schema.sql          tables: images, faces (embedding vector(512))
  face-service/         Python service: detects faces and computes embeddings
    faces.py            model loading and the get_embeddings() function
    main.py             FastAPI app
    compare.py          script for testing the model on your own photos
  web/                  Next.js app
    app/                page and API routes
    components/         React components
    lib/                database connection and photo storage
  worker/
    index.js            Cloudflare Worker: login and container control
  Dockerfile            one image with the web app and the face service
  start.sh              starts both programs inside the container
  wrangler.jsonc        Cloudflare deployment config
  docker-compose.yml    local development database
```

## Running locally

You need Docker, Node.js, and a recent version of Python 3.

**1. Database.** Create a `.env` file in the project root:

```
POSTGRES_PASSWORD=choose-a-password
```

Then start Postgres with pgvector. It listens on port 5433.

```bash
docker compose up -d
```

**2. Face service.**

```bash
cd face-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

It runs at `http://localhost:8000`, with interactive API docs at `http://localhost:8000/docs`.

**3. Web app.** Create `web/.env.local`, using the same password as in step 1:

```
DATABASE_URL=postgres://postgres:choose-a-password@localhost:5433/facesearch
FACE_SERVICE_URL=http://localhost:8000
```

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:3000`. There is no login in local development, and photos are saved to `web/uploads/`.

## API

### Web app

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/photos` | Adds one or more photos to the collection |
| `GET` | `/api/photos/[id]/image` | Returns a stored photo |
| `POST` | `/api/search` | Takes a photo, returns every photo with its similarity score |
| `GET` | `/api/health` | Returns `{"status": "ok"}` |

### Face service

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Returns `{"status": "ok"}` |
| `POST` | `/embed` | Takes an image file, returns one embedding per face found |

Example response from `POST /embed`:

```json
{
  "faces": 2,
  "embeddings": [[0.034, -0.046, ...], [0.012, 0.087, ...]]
}
```

It returns `422` if no face is found and `400` if the file is not an image.

### Testing the model on your own photos

Put some photos in `face-service/photos/`, including several of the same person, then run:

```bash
cd face-service
python compare.py
```

The script prints every pair of faces with its similarity score, most similar first.

## Deployment

The live site runs on Cloudflare. Deploying needs a Cloudflare account on the Workers Paid plan, an R2 bucket named `face-search-photos`, and a Postgres database with the pgvector extension and the tables from `db/schema.sql`.

Set the secrets once:

```bash
npx wrangler secret put DATABASE_URL
npx wrangler secret put R2_ACCOUNT_ID
npx wrangler secret put R2_ACCESS_KEY_ID
npx wrangler secret put R2_SECRET_ACCESS_KEY
npx wrangler secret put SITE_USER
npx wrangler secret put SITE_PASSWORD
npx wrangler secret put SESSION_SECRET
```

Then deploy, with Docker running:

```bash
npx wrangler deploy
```

Wrangler builds the image, uploads it, and publishes the Worker. The container restarts on the first visit after each deploy.

## Roadmap

- [x] Face detection and embedding
- [x] FastAPI service
- [x] PostgreSQL + pgvector storage and similarity search
- [x] Next.js app: add photos to the collection
- [x] Next.js app: search by uploaded photo
- [x] UI design
- [x] Deployment with a login
- [ ] Accuracy evaluation on a labelled dataset
- [ ] Deleting photos from the interface
- [ ] Boxes around the matched faces in results
- [ ] Separate accounts with their own galleries

## Privacy

Face embeddings are biometric data. Only add photos of people who have agreed to it, and do not commit photos to this repository.

## Credits and license

Face recognition uses [EdgeFace](https://github.com/otroshi/edgeface) by the Idiap Research Institute. Its code is under the BSD 3-Clause license, and its pretrained model weights are under CC BY-NC-SA 4.0, so this project is for **non-commercial use only**. Face alignment code is from [AdaFace](https://github.com/mk-minchul/AdaFace) (MIT license).