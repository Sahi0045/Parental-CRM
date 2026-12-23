-- ONE OS — no mock data: remove the sample-data loader and cleaner, and any sample rows that might remain.
-- Only *_oneos / company-suffixed / *_personal objects are touched.
do $$
declare t text;
begin
  foreach t in array array['approvals_oneos', 'events_oneos', 'threads_oneos', 'notifications_oneos', 'contacts_oneos', 'projects_oneos', 'documents_oneos', 'tasks_oneos',
    'investors_nivixpe', 'filings_nivixpe', 'roadmap_nivixpe', 'incidents_nivixpe', 'board_items_nivixpe', 'deals_nivixpe', 'metrics_nivixpe',
    'partners_jetsetterss', 'coupons_jetsetterss', 'merch_jetsetterss', 'commissions_jetsetterss', 'signals_jetsetterss', 'metrics_jetsetterss',
    'vehicles_vimex', 'drivers_vimex', 'customers_vimex', 'trips_vimex', 'invoices_vimex', 'fuel_logs_vimex', 'metrics_vimex',
    'restaurants_dine', 'offers_dine', 'cities_dine', 'payouts_dine', 'tickets_dine', 'metrics_dine',
    'goals_personal', 'journal_personal', 'trips_personal', 'contacts_personal'] loop
    execute format('delete from public.%I where is_sample', t);
  end loop;
end $$;

drop function if exists public.load_sample_data_oneos();
drop function if exists public.clear_sample_data_oneos();
