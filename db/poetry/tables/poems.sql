-- Table: poetry.poems

-- DROP TABLE IF EXISTS poetry.poems;

CREATE TABLE IF NOT EXISTS poetry.poems
(
    poem_id integer NOT NULL GENERATED ALWAYS AS IDENTITY ( INCREMENT 1 START 1 MINVALUE 1 MAXVALUE 2147483647 CACHE 1 ),
    title text COLLATE pg_catalog."default" NOT NULL DEFAULT ''::text,
    draft_body text COLLATE pg_catalog."default",
    CONSTRAINT poems_pkey PRIMARY KEY (poem_id)
)

TABLESPACE pg_default;

ALTER TABLE IF EXISTS poetry.poems
    OWNER to postgres;
