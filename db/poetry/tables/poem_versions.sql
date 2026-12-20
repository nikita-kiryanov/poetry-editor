-- Table: poetry.poem_versions

-- DROP TABLE IF EXISTS poetry.poem_versions;

CREATE TABLE IF NOT EXISTS poetry.poem_versions
(
    version_id integer NOT NULL GENERATED ALWAYS AS IDENTITY ( INCREMENT 1 START 1 MINVALUE 1 MAXVALUE 2147483647 CACHE 1 ),
    poem_id integer NOT NULL,
    body text COLLATE pg_catalog."default" NOT NULL,
    message text COLLATE pg_catalog."default",
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT poem_versions_pkey PRIMARY KEY (version_id),
    CONSTRAINT poem_versions_poem_id_fkey FOREIGN KEY (poem_id)
        REFERENCES poetry.poems (poem_id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE CASCADE
)

TABLESPACE pg_default;

ALTER TABLE IF EXISTS poetry.poem_versions
    OWNER to postgres;
-- Index: poem_versions_poem_id_idx

-- DROP INDEX IF EXISTS poetry.poem_versions_poem_id_idx;

CREATE INDEX IF NOT EXISTS poem_versions_poem_id_idx
    ON poetry.poem_versions USING btree
    (poem_id ASC NULLS LAST)
    TABLESPACE pg_default;
