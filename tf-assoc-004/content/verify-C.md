# verify-C: ref-functions (Terraform v1.12.x docs; versioned URL rendered v1.12.x correctly)

Method: fetched index plus pages for try, can, sum, type, urlencode, lookup, ephemeralasnull, coalesce, matchkeys, templatestring. The index page did not enumerate function names, so the rest rest on reasoned checks of examples and recalled categories (marked medium).

## Errors (wrong text | correct text | source | confidence)

| wrong | correct | source | conf |
|---|---|---|---|
| `urlencode("a b")` -> `"a+b"` | Output is `"a+b"` (docs: `urlencode("Hello World!")` = `Hello+World%21`, space becomes `+`). NOT an error; row is correct. | .../functions/urlencode | high |
| `try(a,b)` and `can(expr)` category "Collection" | Category is "Type conversion" (sidebar lists try, can with tobool/tolist/tostring) | .../functions/try, .../functions/can | high |
| Row "keys/values via for" `[for k,v in m: k]` listed as a function | Not a function (it is a for expression); delete row | n/a | high |
| Trap: "`lookup` needs a default in 0.12+ style usage" | `lookup(map, key, default)`; default is optional "for historical reasons" but omitting it is deprecated since v0.7 (acts like `map[key]`). Better text: "always pass a default; omitting it is deprecated and errors on missing key" | .../functions/lookup | medium-high |
| `matchkeys` row label `matchkeys` with no signature | Signature is `matchkeys(valueslist, keyslist, searchset)`; example result is correct. Docs recommend `for` expressions instead. Not deprecated. Cosmetic only. | .../functions/matchkeys | high |
| `textencodebase64` row: example `-`, result "UTF-16 etc. to base64" | Signature `textencodebase64(string, encoding_name)`, e.g. `textencodebase64("Hello World", "UTF-16LE")` gives base64 of the re-encoded bytes. Vague but not wrong. | recalled | low |

(Rows 1 and 5-6 are listed only for completeness; only rows 2, 3, 4 are real errors.)

## Verified correct (examples reasoned)
All other example results check out: substr("hello",1,3)="ell"; element(["a","b"],3)="b"; slice([1,2,3],1,3)=[2,3]; cidrsubnet("10.0.0.0/16",8,2)="10.0.2.0/24"; cidrhost("10.0.0.0/24",5)="10.0.0.5"; cidrnetmask /16 = "255.255.0.0"; cidrsubnets(...,8,8); log(8,2)=3; signum(-5)=-1; parseint("ff",16)=255; indent(2,"a\nb")="a\n  b"; format("%s-%03d","x",5)="x-005"; transpose({a=["x"]})={x=["a"]}; matchkeys result ["b"]; sum category Collection (confirmed); type is Type conversion and console-only (confirmed); coalesce("", "x")="x" (confirmed); plantimestamp, startswith/endswith (1.3), strcontains (1.5) exist; formatdate/timeadd outputs correct; base64encode("hi")="aGk=".
Categories confirmed: ephemeralasnull is Type conversion (v1.10+); templatestring is String (exists in 1.12).

## Missing functions (exam-relevant or just absent)
- `issensitive(v)` (Type conversion; 1.8+... exists in 1.12) and `ephemeralasnull(v)` (1.10+, Type conversion). Row "sensitive/nonsensitive" lacks issensitive.
- `templatestring(str_ref, vars)` (String, 1.9+).
- `timecmp(a,b)` (Date/time), `strcontains` is present; `trim*` present.
- `sha1`/`sha512`/`filesha1`/`filesha512`/`filebase64sha256`/`filebase64sha512`, `base64gzip`, `rsadecrypt`, `csvdecode`, `textdecodebase64`, `parseint` present, `urlencode` present.
- Terraform-specific functions category (absent from the table): provider-defined `provider::terraform::encode_tfvars`, `decode_tfvars`, `encode_expr` (1.8+). Mentioned on the functions index.
- `cidrcontains` not verified for 1.12 (unverifiable here); `tobool/tolist/...` are present.
- Not functions: `terraform_data` is a resource, not a function.

## Removed / deprecated
`list()` and `map()` were removed in 0.15 (use tolist/tomap or `[]`/`{}`); not in the table, fine. `zipmap` is NOT removed. `matchkeys` is not deprecated. `lookup` without default is deprecated. `sensitive` is current.

## Unverifiable
Individual pages for most remaining rows were not fetched; the index did not list names. Their categories rest on memory (confidence medium-high). `cidrcontains` existence in 1.12 not checked.
