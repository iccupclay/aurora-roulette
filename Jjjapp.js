// Add your Supabase Project URL and publishable key below.
// Never put a secret/service_role key in browser code.
const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
const SUPABASE_PUBLISHABLE_KEY = "YOUR_SUPABASE_PUBLISHABLE_KEY";

const $ = (id) => document.getElementById(id);
let supabaseClient = null;
let currentUser = null;

function setup() {
  if (!window.supabase || SUPABASE_URL.startsWith("YOUR_") || SUPABASE_PUBLISHABLE_KEY.startsWith("YOUR_")) {
    $("authMsg").textContent = "Site setup is not finished yet: Supabase settings are missing.";
    $("signup").disabled = $("login").disabled = true;
    return;
  }
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  $("signup").addEventListener("click", signUp);
  $("login").addEventListener("click", signIn);
  $("logout").addEventListener("click", signOut);
  $("spin").addEventListener("click", spin);
  restoreSession();
}
function emailFor(name) { return name.trim().toLowerCase() + "@aurora-user.invalid"; }
function validName(name) { return /^[a-zA-Z0-9_]{3,20}$/.test(name); }
async function signUp() {
  const name = $("username").value.trim(), pass = $("password").value;
  if (!validName(name)) return msg("Username: 3–20 letters, numbers or underscore.");
  if (pass.length < 6) return msg("Password must be at least 6 characters.");
  const { data, error } = await supabaseClient.auth.signUp({ email: emailFor(name), password: pass, options: { data: { username: name } } });
  if (error) return msg(error.message);
  if (data.session) await showGame(data.user);
  else msg("Account created. If email confirmation is enabled, check the Supabase Auth settings or sign in after confirmation.");
}
async function signIn() {
  const name = $("username").value.trim(), pass = $("password").value;
  if (!validName(name) || !pass) return msg("Enter your username and password.");
  const { data, error } = await supabaseClient.auth.signInWithPassword({ email: emailFor(name), password: pass });
  if (error) return msg(error.message);
  await showGame(data.user);
}
async function restoreSession() {
  const { data } = await supabaseClient.auth.getSession();
  if (data.session) await showGame(data.session.user);
}
async function showGame(user) {
  currentUser = user;
  const { data: profile, error } = await supabaseClient.from("profiles").select("username,balance").eq("id", user.id).single();
  if (error) return msg("Profile not ready. Please sign out and sign in again. " + error.message);
  $("auth").classList.add("hidden"); $("game").classList.remove("hidden");
  $("playerName").textContent = profile.username;
  $("balance").textContent = Number(profile.balance).toLocaleString();
  $("result").textContent = "Choose your bet and spin.";
}
async function spin() {
  const amount = Number($("bet").value);
  if (!Number.isSafeInteger(amount) || amount < 1) return result("Enter a valid whole-number bet.");
  $("spin").disabled = true; $("result").textContent = "Spinning…";
  const { data, error } = await supabaseClient.rpc("play_roulette", { p_bet: amount });
  $("spin").disabled = false;
  if (error) return result(error.message);
  const round = Array.isArray(data) ? data[0] : data;
  $("balance").textContent = Number(round.new_balance).toLocaleString();
  result(`Number: ${round.result_number} · ${round.color.toUpperCase()} · ${round.net_change >= 0 ? "+" : ""}${Number(round.net_change).toLocaleString()} credits`);
}
async function signOut() {
  await supabaseClient.auth.signOut(); currentUser = null;
  $("game").classList.add("hidden"); $("auth").classList.remove("hidden");
}
function msg(text) { $("authMsg").textContent = text; }
function result(text) { $("result").textContent = text; }
setup();
