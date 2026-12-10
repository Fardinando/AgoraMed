create table public.cupons_homologacao (
 codigo_hash text primary key check (codigo_hash ~ '^[a-f0-9]{64}$'),
 curso_id uuid not null references public.cursos(id),
 expira_em timestamptz not null,
 pedido_id uuid unique references public.pedidos_pagamento(id)
);
alter table public.cupons_homologacao enable row level security;
revoke all on public.cupons_homologacao from public, anon, authenticated;
create function public.reservar_pedido_com_cupom_homologacao(p_id uuid,p_curso uuid,p_hash text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.cupons_homologacao; p public.pedidos_pagamento;
begin
 select * into c from public.cupons_homologacao where codigo_hash=p_hash and curso_id=p_curso for update;
 if not found or (c.pedido_id is null and c.expira_em<=now()) or (c.pedido_id is not null and c.pedido_id<>p_id) then raise exception 'CUPOM_INDISPONIVEL'; end if;
 if c.pedido_id=p_id then
  select * into p from public.pedidos_pagamento where id=p_id;
  if not found or p.usuario_id is not null or p.criado_em<now()-interval '1 day' then raise exception 'CUPOM_INDISPONIVEL'; end if;
  return to_jsonb(p);
 end if;
 if exists(select 1 from public.pedidos_pagamento where id=p_id) then raise exception 'CUPOM_INDISPONIVEL'; end if;
 perform public.reservar_pedido_pagamento_sem_conta(p_id,p_curso);
 update public.pedidos_pagamento set preco_centavos=greatest(100,round(preco_centavos::numeric/100)::integer) where id=p_id and order_id is null returning * into p;
 if not found then raise exception 'CUPOM_INDISPONIVEL'; end if;
 update public.cupons_homologacao set pedido_id=p_id where codigo_hash=p_hash;
 return to_jsonb(p);
end $$;
revoke all on function public.reservar_pedido_com_cupom_homologacao(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.reservar_pedido_com_cupom_homologacao(uuid,uuid,text) to service_role;