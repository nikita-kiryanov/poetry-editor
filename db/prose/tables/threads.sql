-- Table: prose.threads

-- DROP TABLE IF EXISTS prose.threads;

CREATE TABLE IF NOT EXISTS prose.threads
(
    thread_id integer NOT NULL GENERATED ALWAYS AS IDENTITY ( INCREMENT 1 START 1 MINVALUE 1 MAXVALUE 2147483647 CACHE 1 ),
    project_id integer NOT NULL,
    title text COLLATE pg_catalog."default" NOT NULL DEFAULT ''::text,
    CONSTRAINT threads_pkey PRIMARY KEY (thread_id),
    CONSTRAINT threads_project_id_fkey FOREIGN KEY (project_id)
        REFERENCES prose.projects (project_id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE CASCADE
)

TABLESPACE pg_default;

ALTER TABLE IF EXISTS prose.threads
    OWNER to postgres;
-- Index: threads_project_id_idx

-- DROP INDEX IF EXISTS prose.threads_project_id_idx;

CREATE INDEX IF NOT EXISTS threads_project_id_idx
    ON prose.threads USING btree
    (project_id ASC NULLS LAST)
    TABLESPACE pg_default;
