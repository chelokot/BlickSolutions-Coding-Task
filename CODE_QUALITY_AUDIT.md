# Code Quality Audit

## Scope
This audit focuses on backend API behavior, frontend data flow, and the surrounding test coverage.
The goal is to remove hidden failure modes, improve type safety, and make the code easier to
read, maintain, and extend without adding accidental complexity.

## Issues

### Backend

#### BE-01 Environment bootstrap is missing
- Problem: The backend depends on environment variables but never initializes dotenv, even
  though it is listed as a dependency.
- Impact: Local development can fail silently because the configuration file is never loaded.
- Fix: Load dotenv before config is read so MONGODB_URI and PORT are reliably available.

#### BE-02 Port parsing accepts invalid values
- Problem: PORT is converted with Number() and NaN falls back, but invalid numeric ranges
  are not rejected.
- Impact: A misconfigured PORT can lead to runtime failures that are hard to diagnose.
- Fix: Parse PORT with explicit bounds and clear errors for invalid values.

#### BE-03 Configuration parsing is not centralized
- Problem: Validation and normalization logic is embedded directly in config construction.
- Impact: The intent of configuration rules is not obvious and becomes hard to reuse.
- Fix: Introduce explicit parsing helpers for required strings and optional numeric values.

#### BE-04 Route concerns are mixed into app setup
- Problem: The main app file contains routing, validation, and error handling in one place.
- Impact: The file is harder to read and grows quickly when new endpoints are added.
- Fix: Extract item routes into a dedicated router module and keep app setup minimal.

#### BE-05 Repeated try/catch blocks for every route
- Problem: Each handler manually wraps logic in try/catch and forwards errors.
- Impact: Repetition obscures the actual business logic and increases boilerplate.
- Fix: Introduce a shared async handler wrapper to centralize error forwarding.

#### BE-06 Body validation does not verify object shape
- Problem: Validation reads request.body fields directly without guarding against arrays or
  non-object payloads.
- Impact: Invalid payloads produce unclear errors and can slip through partially.
- Fix: Validate that the request body is a plain object before reading fields.

#### BE-07 JSON parse errors are not normalized
- Problem: Invalid JSON can produce Express default errors instead of structured API output.
- Impact: Clients receive inconsistent error formats for a common failure case.
- Fix: Detect JSON parsing failures and return a consistent 400 JSON response.

#### BE-08 Unknown routes do not return JSON
- Problem: The API falls back to Express default 404 text responses.
- Impact: API consumers receive non-JSON responses that break error handling on the client.
- Fix: Add a not-found handler that returns JSON with a clear message.

#### BE-09 Mongoose version key leaks to clients
- Problem: __v is returned in API responses.
- Impact: Clients see internal persistence details and inconsistent shapes.
- Fix: Disable the version key on the schema so it is never serialized.

#### BE-10 Serialization path is inconsistent across endpoints
- Problem: Some endpoints use lean() while others serialize Mongoose documents.
- Impact: Response shapes are not guaranteed to be consistent across routes.
- Fix: Use a single serialization path for all endpoints.

#### BE-11 Database module only supports connect
- Problem: There is no public way to close the database connection.
- Impact: Tests and graceful shutdowns have to reach into mongoose directly.
- Fix: Provide a disconnect function in the database module.

#### BE-12 Server lifecycle does not handle termination signals
- Problem: SIGTERM and SIGINT are not handled.
- Impact: Production shutdowns can leave open sockets or hanging DB connections.
- Fix: Add graceful shutdown that closes the server and the database connection.

### Frontend

#### FE-01 204 responses rely on an unsafe type cast
- Problem: The API client returns undefined as a generic response type for 204 responses.
- Impact: Type safety is broken and runtime errors can be masked.
- Fix: Split JSON and void requests so 204 responses are handled explicitly.

#### FE-02 Content-Type is set for all requests
- Problem: GET and DELETE calls still send a JSON Content-Type header.
- Impact: This can trigger unnecessary preflight requests and does not reflect actual bodies.
- Fix: Only set Content-Type when a JSON body is present.

#### FE-03 API requests cannot be aborted
- Problem: The API client does not accept AbortSignal values.
- Impact: Components must rely on manual flags to avoid stale updates.
- Fix: Add signal support in API requests and use AbortController in the UI.

#### FE-04 Error parsing lacks robust fallback
- Problem: Response parsing ignores statusText and treats content-type absence inconsistently.
- Impact: Users see vague error messages for non-JSON responses.
- Fix: Prefer JSON message when present, otherwise fall back to text or statusText.

#### FE-05 API base URL is not normalized
- Problem: Trailing slashes are not removed and empty values are treated as valid.
- Impact: Requests can end up with double slashes or unexpected base URLs.
- Fix: Normalize the base URL and fall back to the default only when a real value exists.

#### FE-06 Trivial derived values use useMemo
- Problem: Small calculations are wrapped in memoization without benefit.
- Impact: The component is harder to read and reason about.
- Fix: Calculate derived values directly in a clear summary function.

#### FE-07 Progress and status labels use nested ternaries
- Problem: Complex ternary chains reduce readability and hide intent.
- Impact: Future changes are more error-prone.
- Fix: Replace with explicit helper functions and clear conditional logic.

#### FE-08 Item submission is not form-based
- Problem: The input relies on keydown handling instead of form submission semantics.
- Impact: Accessibility and keyboard behavior are less predictable.
- Fix: Wrap input and button in a form and handle submit events.

#### FE-09 Add readiness logic is incomplete
- Problem: The add button ignores initial loading state and only considers isSaving.
- Impact: Users can submit while data is still loading.
- Fix: Gate add capability on loading, saving, and trimmed input.

#### FE-10 Item actions have no per-item pending state
- Problem: Toggle and delete actions can be triggered multiple times concurrently.
- Impact: Responses can arrive out of order and overwrite newer state.
- Fix: Track pending item IDs and block actions while they are in flight.

#### FE-11 Abort errors are shown to users
- Problem: Aborted initial loads are treated like real failures.
- Impact: Users see misleading error messages.
- Fix: Detect abort errors and skip setting user-facing error state.

#### FE-12 UI logic is interleaved with data operations
- Problem: The component mixes state math, UI labels, and API logic in one block.
- Impact: The mental model is large and hard to navigate.
- Fix: Extract helper functions that group related logic and keep render clean.

#### FE-13 Shopping item types are incomplete
- Problem: The frontend type omits updatedAt even though the backend includes it.
- Impact: Types drift from reality and reduce confidence in API changes.
- Fix: Include updatedAt and keep the type aligned with API output.

### Tests

#### TE-01 API tests only cover happy paths
- Problem: There are no tests for invalid request bodies.
- Impact: Validation regressions are easy to miss.
- Fix: Add tests for missing or invalid fields.

#### TE-02 Not-found paths are untested
- Problem: Updates and deletes do not test the 404 response path.
- Impact: Error handling regressions are not detected.
- Fix: Add tests for not-found update and delete cases.

#### TE-03 Invalid ObjectId handling is untested
- Problem: The API accepts invalid IDs in tests without validation coverage.
- Impact: Input validation failures can ship unnoticed.
- Fix: Add tests that verify 400 responses for invalid ObjectId values.

#### TE-04 JSON parse error handling is untested
- Problem: Invalid JSON bodies are not tested.
- Impact: Error middleware could regress without coverage.
- Fix: Add a test that sends malformed JSON and expects a 400 JSON response.
