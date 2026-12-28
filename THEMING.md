# Theming Film Nerd

A skin can replace any of the pages with its own. For a button that opens Film Nerd, see the [README](README.md#for-skin-makers).

## Just the colours and text sizes

They're in `colors.xml` and `fonts.xml`, in the `filmnerd` folder. An update replaces both, so keep a copy of yours. If you make the `text` font bigger, long pages will be cut off, because the add-on works out how many words fit.

## Replacing a page

Name a window after the page. Copy ours to start from:

| Page | Window | Ours |
| --- | --- | --- |
| The pages you turn | `<window name="addon.filmnerd.reader">` | `reader.xml` |
| The same, opened from Settings | `<window name="addon.filmnerd.main">` | `main.xml` |
| Choosing a person | `<window name="addon.filmnerd.people">` | `people.xml` |
| One person | `<window name="addon.filmnerd.person">` | `person.xml` |

Then put `filmnerd.` in front of every list, value and script. `Addon(pages)` becomes `Addon(filmnerd.pages)`, `Addon.Info(who)` becomes `Addon.Info(filmnerd.who)`, and `RunScript(crew)` becomes `RunScript(filmnerd.crew)`.

Your skin also needs the colours and fonts the page uses, and a copy of `nobody.jpg`, the backdrop behind the initials.

## The lists

| List | Each item |
| --- | --- |
| `pages` | One full-screen page. `.Badge` says which kind |
| `contents` | A line of the contents: `.Title`, `.Label2` (the part it's in), `.Meta` (its page number) |
| `people` | `.Title`, `.Label2` (what they did), `.Meta` (initials), `.Art(thumb)` |
| `mine` | One of their films in the library: `.Title`, `.Label2` (year), `.Art(thumb)` |
| `films` | The same, for everything they made |

## Kinds of page

| `.Badge` | What to show |
| --- | --- |
| `cover` | `.Title`, `.Label2` (year), `.Plot`, `.Art(fanart)`, and the value `status` |
| `contents` | `.Title`. The `contents` list goes on top of this page |
| `facts` | `.Title`, and the values `fact0` to `fact7` with `value0` to `value7` |
| `people` | `.Title`, and `name0` to `name4`, `role0` to `role4`, `face0` to `face4` and `letters0` to `letters4` |
| `releases` | `.Title`, and `what0` to `what7`, `where0` to `where7` and `when0` to `when7` |
| `text` | `.Label2` (the part it's in), `.Title`, `.Plot` |
| `end` | `.Title`, `.Plot` |

Values that aren't used are empty, so hide their boxes with `String.IsEmpty`.

A `text` page's words are cut to fit 1680 x 690 at size 38. Give them at least that much room.

## One person

Values: `who`, `did`, `about`, `face`, `letters`, `minecount`, `filmscount`. `minenote` and `filmsnote` hold a message while a row is loading or has nothing in it, and are empty once there are films to show.

## Pieces that have to stay

- The contents are always page 2, and `reader.xml` counts on it. `Control.Move` needs a plain number, so there's one line for each page it can jump to.
- On the `people` page, OK runs `RunScript(crew)`, which opens the people.
- The Sources page, `end`, credits Wikipedia and TMDB. Please keep it.
