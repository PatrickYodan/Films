-- Séries : un film de type SERIE contient des saisons, chaque saison des épisodes.
-- Les vidéos, sous-titres et visionnages d'une série sont rattachés à l'épisode ; ceux d'un film restent rattachés au film.

CREATE SEQUENCE IF NOT EXISTS saison_id_seq START 1 INCREMENT 50;

CREATE TABLE saison (
    id         BIGINT PRIMARY KEY,
    film_id    BIGINT   NOT NULL REFERENCES film (id) ON DELETE CASCADE,
    numero     SMALLINT NOT NULL CHECK (numero > 0),
    titre      VARCHAR(255),
    synopsis   VARCHAR(2000),
    annee      INT,
    create_by  VARCHAR(255),
    create_at  TIMESTAMP,
    update_by  VARCHAR(255),
    update_at  TIMESTAMP,
    version    BIGINT   NOT NULL DEFAULT 0,
    -- Différée : permet de renuméroter les saisons dans une même transaction
    UNIQUE (film_id, numero) DEFERRABLE INITIALLY DEFERRED
);

CREATE SEQUENCE IF NOT EXISTS episode_id_seq START 1 INCREMENT 50;

CREATE TABLE episode (
    id            BIGINT PRIMARY KEY,
    saison_id     BIGINT       NOT NULL REFERENCES saison (id) ON DELETE CASCADE,
    numero        SMALLINT     NOT NULL CHECK (numero > 0),
    titre         VARCHAR(255) NOT NULL,
    synopsis      VARCHAR(2000),
    duree_minutes INT,
    vignette_url  VARCHAR(500),
    -- Épisode visible sans pass (ex. le premier épisode offert pour faire découvrir la série)
    gratuit       BOOLEAN      NOT NULL DEFAULT FALSE,
    create_by     VARCHAR(255),
    create_at     TIMESTAMP,
    update_by     VARCHAR(255),
    update_at     TIMESTAMP,
    version       BIGINT       NOT NULL DEFAULT 0,
    -- Différée : permet de réordonner les épisodes dans une même transaction
    UNIQUE (saison_id, numero) DEFERRABLE INITIALLY DEFERRED
);

-- Vidéos : rattachées soit au film, soit à un épisode (jamais les deux).
ALTER TABLE fichier_video
    ALTER COLUMN film_id DROP NOT NULL,
    ADD COLUMN episode_id BIGINT REFERENCES episode (id) ON DELETE CASCADE,
    ADD CONSTRAINT ck_fichier_video_proprietaire CHECK ((film_id IS NULL) <> (episode_id IS NULL)),
    ADD CONSTRAINT uq_fichier_video_episode_qualite UNIQUE (episode_id, qualite);

-- Sous-titres : même principe.
ALTER TABLE sous_titre
    ALTER COLUMN film_id DROP NOT NULL,
    ADD COLUMN episode_id BIGINT REFERENCES episode (id) ON DELETE CASCADE,
    ADD CONSTRAINT ck_sous_titre_proprietaire CHECK ((film_id IS NULL) <> (episode_id IS NULL));
CREATE INDEX idx_sous_titre_episode ON sous_titre (episode_id);

-- Visionnage : garde la série (film_id) pour « Reprendre », et précise l'épisode (NULL pour un film).
ALTER TABLE visionnage
    ADD COLUMN episode_id BIGINT REFERENCES episode (id) ON DELETE CASCADE,
    DROP CONSTRAINT visionnage_pkey;
CREATE UNIQUE INDEX uq_visionnage ON visionnage (utilisateur_id, film_id, COALESCE(episode_id, 0));
