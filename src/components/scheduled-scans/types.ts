export interface ScheduledScan {
  id:                 string;
  user_id:            string;
  label:              string | null;
  target:             string | null;
  target_group_id:    string | null;
  tools:              string[];
  options:            Record<string, unknown> | null;
  preset_key:         string | null;
  cron_expression:    string;
  cron_description:   string | null;
  timezone:           string;
  is_active:          boolean;
  notify_on_complete: boolean;
  notify_on_failure:  boolean;
  next_run_at:        string | null;
  last_run_at:        string | null;
  last_scan_id:       string | null;
  run_count:          number;
  created_at:         string | null;
  updated_at:         string | null;
}
