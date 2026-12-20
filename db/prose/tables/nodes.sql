-- Table: prose.nodes

-- DROP TABLE IF EXISTS prose.nodes;

CREATE TABLE IF NOT EXISTS prose.nodes
(
    node_id integer NOT NULL GENERATED ALWAYS AS IDENTITY ( INCREMENT 1 START 1 MINVALUE 1 MAXVALUE 2147483647 CACHE 1 ),
    thread_id integer NOT NULL,
    "position" integer NOT NULL,
    body text COLLATE pg_catalog."default" NOT NULL DEFAULT ''::text,
    CONSTRAINT nodes_pkey PRIMARY KEY (node_id),
    CONSTRAINT nodes_thread_id_position_key UNIQUE (thread_id, "position")
        DEFERRABLE INITIALLY DEFERRED,
    CONSTRAINT nodes_thread_id_fkey FOREIGN KEY (thread_id)
        REFERENCES prose.threads (thread_id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE CASCADE
)

TABLESPACE pg_default;

ALTER TABLE IF EXISTS prose.nodes
    OWNER to postgres;
