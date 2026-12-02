-- Незнакомый человек, написавший боту без ссылки, попадает к ИИ-ассистенту демо-барбершопа (slug 'demo').
do $m$
declare d text; n text;
begin
  d := pg_get_functiondef('public.tg_route_text'::regproc);
  n := replace(d,
    E'    if not found then\n      return jsonb_build_object(''mode'', ''reply'', ''text'',\n        ''Здравствуйте! Чтобы задать вопрос, откройте страницу записи нужного места и нажмите «Задать вопрос в Telegram».'');\n    end if;',
    E'    if not found then\n      select * into b from public.businesses where slug = ''demo'';\n      if not found then\n        return jsonb_build_object(''mode'', ''reply'', ''text'',\n          ''Здравствуйте! Чтобы задать вопрос, откройте страницу записи нужного места и нажмите «Задать вопрос в Telegram».'');\n      end if;\n    end if;');
  if n = d then raise exception 'fragment not found'; end if;
  execute n;
end $m$;
