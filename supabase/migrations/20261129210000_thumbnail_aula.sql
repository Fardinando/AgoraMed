alter table public.aulas add column thumbnail_url text not null default '';

-- Preserve the thumbnail when an older editor omits the field.
do $migration$
declare
  source text;
  updated text;
begin
  source := pg_get_functiondef('public.salvar_curso_atomico(jsonb,integer,jsonb,uuid,uuid,text)'::regprocedure);
  updated := replace(source, $old$for p in select * from jsonb_array_elements(a->'materiais') loop$old$,
    $new$if a ? 'thumbnail_url' then
          update public.aulas set thumbnail_url = coalesce(a->>'thumbnail_url', '')
          where id = aid and thumbnail_url is distinct from coalesce(a->>'thumbnail_url', '');
        end if;
        for p in select * from jsonb_array_elements(a->'materiais') loop$new$);
  if updated = source then
    raise exception 'Função de salvamento incompatível';
  end if;
  execute updated;
end $migration$;
