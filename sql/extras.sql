-- Supabase PostgreSQL security and balance helpers for SmartKhata

alter table shops enable row level security;
alter table customers enable row level security;
alter table entries enable row level security;
alter table reminders enable row level security;
alter table risk_scores enable row level security;
alter table if exists audit_log enable row level security;

create or replace view v_customer_balance as
select
    c.id as customer_id,
    c.shop_id,
    c.name,
    coalesce(sum(case when e.entry_type = 'credit' then e.amount else 0 end), 0)::numeric(12, 2)
        as total_credit,
    coalesce(sum(case when e.entry_type = 'payment' then e.amount else 0 end), 0)::numeric(12, 2)
        as total_paid,
    (
        coalesce(sum(case when e.entry_type = 'credit' then e.amount else 0 end), 0)
        - coalesce(sum(case when e.entry_type = 'payment' then e.amount else 0 end), 0)
    )::numeric(12, 2) as balance
from customers c
left join entries e on e.customer_id = c.id
group by c.id, c.shop_id, c.name;

create or replace function customer_balance(p_customer_id integer)
returns numeric
language sql
stable
as $$
    select (
        coalesce(sum(case when entry_type = 'credit' then amount else 0 end), 0)
        - coalesce(sum(case when entry_type = 'payment' then amount else 0 end), 0)
    )::numeric(12, 2)
    from entries
    where customer_id = p_customer_id;
$$;
