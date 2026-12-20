-- Table: prose.projects

-- DROP TABLE IF EXISTS prose.projects;

CREATE TABLE IF NOT EXISTS prose.projects
(
    project_id integer NOT NULL GENERATED ALWAYS AS IDENTITY ( INCREMENT 1 START 1 MINVALUE 1 MAXVALUE 2147483647 CACHE 1 ),
    title text COLLATE pg_catalog."default" NOT NULL DEFAULT ''::text,
    CONSTRAINT projects_pkey PRIMARY KEY (project_id)
)

TABLESPACE pg_default;

ALTER TABLE IF EXISTS prose.projects
    OWNER to postgres;
