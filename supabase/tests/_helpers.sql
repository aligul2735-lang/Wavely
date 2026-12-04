-- Test yardımcıları (her test çalıştırmasında yeniden kurulur)
drop schema if exists tests cascade;
create schema tests;
grant usage on schema tests to anon, authenticated, service_role;

create function tests.ok(p_cond boolean, p_name text) returns void language plpgsql as $$
begin
  if p_cond is distinct from true then
    raise exception 'FAIL: %', p_name;
  end if;
  raise notice 'ok - %', p_name;
end;
$$;

-- p_sql çalıştırıldığında mesajı p_expected içeren bir hata vermeli
create function tests.throws(p_sql text, p_expected text, p_name text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm like '%' || p_expected || '%' then
      raise notice 'ok - %', p_name;
      return;
    end if;
    raise exception 'FAIL: % (beklenen "%", gelen "%")', p_name, p_expected, sqlerrm;
  end;
  raise exception 'FAIL: % (hata bekleniyordu: %)', p_name, p_expected;
end;
$$;

create function tests.create_user(p_email text, p_name text) returns uuid language sql as $$
  insert into auth.users (email, raw_user_meta_data)
  values (p_email, jsonb_build_object('full_name', p_name))
  returning id;
$$;

-- Kullanıcı gibi davran: önce `reset role;` sonra `select tests.login(:'alice');`
create function tests.login(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, false);
  perform set_config('request.jwt.claim.role', 'authenticated', false);
  perform set_config('role', 'authenticated', false);
end;
$$;

create function tests.login_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', '', false);
  perform set_config('request.jwt.claim.role', 'anon', false);
  perform set_config('role', 'anon', false);
end;
$$;

grant execute on all functions in schema tests to anon, authenticated, service_role;
