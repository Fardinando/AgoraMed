alter table public.pedidos_pagamento add column if not exists email_matricula text;
create or replace function public.registrar_email_matricula(p_id uuid,p_email text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.pedidos_pagamento; e text:=lower(btrim(p_email));
begin
 if e is null or length(e)>254 or e !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'EMAIL_INVALIDO'; end if;
 select * into p from public.pedidos_pagamento where id=p_id for update;
 if not found or p.usuario_id is not null then raise exception 'PEDIDO_INCOMPATIVEL'; end if;
 if p.email_matricula=e then return to_jsonb(p); end if;
 if p.email_matricula is not null or p.order_id is not null then raise exception 'PEDIDO_INCOMPATIVEL'; end if;
 update public.pedidos_pagamento set email_matricula=e where id=p_id returning * into p;
 return to_jsonb(p);
end $$;
revoke all on function public.registrar_email_matricula(uuid,text) from public,anon,authenticated;
grant execute on function public.registrar_email_matricula(uuid,text) to service_role;
create or replace function public.confirmar_pagamento_com_email(p_id uuid,p_estado text,p_atualizado timestamptz,p_email text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.pedidos_pagamento; email_normalizado text; resultado jsonb;
begin
 email_normalizado:=nullif(lower(btrim(coalesce(p_email,''))),'');
 if email_normalizado is not null and email_normalizado !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'E-mail do pagador inválido'; end if;
 select * into p from public.pedidos_pagamento where id=p_id for update;
 if not found or p.order_id is null or p.order_id like 'ORDTST%' then raise exception 'Pedido inválido'; end if;
 if p.email_matricula is null and p.payer_email is not null and email_normalizado is not null and p.payer_email<>email_normalizado then raise exception 'E-mail do pagador incompatível'; end if;
 if p.payer_email is null and email_normalizado is not null then
  update public.pedidos_pagamento set payer_email=email_normalizado where id=p_id returning * into p;
 end if;
 resultado:=public.confirmar_pagamento(p_id,p_estado,p_atualizado);
 return resultado||jsonb_build_object('emailPagador',coalesce(p.email_matricula,p.payer_email));
end $$;
revoke all on function public.confirmar_pagamento_com_email(uuid,text,timestamptz,text) from public,anon,authenticated;
grant execute on function public.confirmar_pagamento_com_email(uuid,text,timestamptz,text) to service_role;

create or replace function public.reivindicar_pedido_pagamento(p_id uuid,p_usuario uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p public.pedidos_pagamento; f public.perfis; email_normalizado text;
begin
 select * into p from public.pedidos_pagamento where id=p_id for update;
 if not found or p.curso_id<>'fa3c5d8d-94c4-4321-be7a-1cc45741a983'::uuid then raise exception 'PEDIDO_INCOMPATIVEL'; end if;
 if p.estado<>'aprovado' or p.acesso_ate is null or p.acesso_ate<=now() then raise exception 'PAGAMENTO_NAO_APROVADO'; end if;
 if coalesce(p.email_matricula,p.payer_email) is null then raise exception 'EMAIL_DO_PAGADOR_AUSENTE'; end if;
 select * into f from public.perfis where id=p_usuario and liberado and papel='aluno' for update;
 if not found then raise exception 'CONTA_INDISPONIVEL'; end if;
 email_normalizado:=lower(btrim(f.email));
 if not exists(select 1 from auth.users u where u.id=p_usuario and u.email_confirmed_at is not null and lower(btrim(u.email))=email_normalizado) then raise exception 'CONTA_INDISPONIVEL'; end if;
 if email_normalizado is distinct from coalesce(p.email_matricula,p.payer_email) then raise exception 'EMAIL_DO_PAGADOR_DIFERENTE'; end if;
 if p.usuario_id is not null and p.usuario_id<>p_usuario then raise exception 'PEDIDO_JA_VINCULADO'; end if;
 update public.pedidos_pagamento set usuario_id=p_usuario where id=p_id and usuario_id is null;
 insert into public.matriculas(usuario_id,curso_id,origem,expira_em,pedido_pagamento_id)
 values(p_usuario,p.curso_id,'mercado_pago',p.acesso_ate,p.id)
 on conflict(usuario_id,curso_id) do update set
  expira_em=greatest(public.matriculas.expira_em,excluded.expira_em),
  pedido_pagamento_id=excluded.pedido_pagamento_id
 where public.matriculas.origem='mercado_pago';
 if not exists(select 1 from public.matriculas m where m.usuario_id=p_usuario and m.curso_id=p.curso_id and m.pedido_pagamento_id=p.id and m.expira_em>now()) then
  raise exception 'MATRICULA_NAO_VINCULADA';
 end if;
 return jsonb_build_object('acessoLiberado',true,'inicio',p.confirmado_em,'fim',p.acesso_ate,'emailPagador',coalesce(p.email_matricula,p.payer_email));
end $$;
revoke all on function public.reivindicar_pedido_pagamento(uuid,uuid) from public,anon,authenticated;
grant execute on function public.reivindicar_pedido_pagamento(uuid,uuid) to service_role;

create or replace function public.recuperar_compras_confirmadas(p_usuario uuid)
returns integer language plpgsql security definer set search_path='' as $$
declare pedido record; e text; n integer:=0;
begin
 select lower(btrim(f.email)) into e from public.perfis f join auth.users u on u.id=f.id where f.id=p_usuario and f.liberado and f.papel='aluno' and u.email_confirmed_at is not null and lower(btrim(u.email))=lower(btrim(f.email));
 if e is null then return 0; end if;
 for pedido in select id from public.pedidos_pagamento where usuario_id is null and estado='aprovado' and acesso_ate>now() and email_matricula=e and curso_id='fa3c5d8d-94c4-4321-be7a-1cc45741a983'::uuid order by confirmado_em,id loop
  begin
   perform public.reivindicar_pedido_pagamento(pedido.id,p_usuario); n:=n+1;
  exception when raise_exception then null;
  end;
 end loop;
 return n;
end $$;
revoke all on function public.recuperar_compras_confirmadas(uuid) from public,anon,authenticated;
grant execute on function public.recuperar_compras_confirmadas(uuid) to service_role;
