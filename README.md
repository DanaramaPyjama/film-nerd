# Film Nerd

An add-on for Realfin, the Jellyfin client for Android TV. It shows how a film was made, who made it, what else they made, and when it came out on disc and digital.

By DanaramaPyjama. Not made by Wikipedia, Wikidata or TMDB.

![The first page for Blade Runner: its artwork, the title and a short introduction](images/cover.jpg)
*The first page*

![The contents for Blade Runner, from At a glance and the people behind it to casting, design and music](images/contents.jpg)
*The contents*

![Eight facts about the film, including where it was made, what it cost and the awards it won](images/glance.jpg)
*At a glance*

![Ridley Scott's page: his photo, a short biography, his films in the library, and everything he's made](images/person.jpg)
*Someone behind the film, and everything else they made*

## What it does

- **At a glance:** cameras, picture shape, where it was filmed, what it's based on, cost, box office and awards.
- **The people behind it:** director, writers, cinematography, design, editing, music and more. OK on someone shows a short biography, their films in your library, and everything else they made, newest first.
- **On disc and digital:** UK and US release dates, with the formats when they're known. This part needs a TMDB key.
- **Home release and Restoration:** what's been written about the discs, and any new scan or remaster.
- **The stories:** development, casting, filming, effects, music, themes and more.

It leaves out the plot, but the stories can still give things away. Any part with nothing to show is left out, so a famous film gets far more pages than an obscure one.

Films only, and in English only.

## Setting it up

1. **Add it.** In Realfin: Settings > Add-ons > Get More Add-ons > Add from a Link, and type `DanaramaPyjama/film-nerd`.
2. **Turn it on** in Settings > Add-ons.
3. **Add a TMDB key if you'd like release dates.** They're free at [themoviedb.org](https://www.themoviedb.org), in your account's settings, under API. Type it into Film Nerd's settings on the TV.

## Using it

Hold OK on a film and choose **Film Nerd**. Left and right turn the pages. OK goes to the contents, and OK on a line there jumps to it.

If your skin has a button for it in the player, the film pauses while you read and carries on when you close it. You can turn that off in Film Nerd's settings.

"In your library" means anything in your server's libraries, collections, catalogues or favourites. It reads those lists the first time, which can take a while, and keeps them on your device.

## Worth knowing

- A format that isn't listed may still exist. TMDB's notes are filled in by volunteers.
- No Restoration page only means the article doesn't mention one.
- Wikipedia, Wikidata and TMDB are asked about the film you open, so they can tell which one it is.

## A button for your skin

[Skimpy Pyjamas](https://github.com/DanaramaPyjama/skimpy-pyjamas) has a button for it on Details and one in the player, and you can add them to yours. It needs two things from the add-on:

| Use | What it does |
| --- | --- |
| `RunScript(filmnerd.show,$INFO[Page.Id])` | Opens Film Nerd for the film on the page, or the one playing |
| `!String.IsEmpty(Addon.Info(filmnerd.ready))` | True while the add-on is on, so the button can hide without it |

Keep `!Page.IsSeries` as well, as it only covers films.

**With words.** Put this in your `details` window, in the same `grouplist` as your other buttons:

```xml
<control type="button" id="311">
  <width>auto</width>
  <height>64</height>
  <radius>32</radius>
  <textoffsetx>36</textoffsetx>
  <font>body</font>
  <color>fill</color>
  <focuscolor>focus</focuscolor>
  <textcolor>text</textcolor>
  <focusedcolor>onfocus</focusedcolor>
  <label>Film Nerd</label>
  <visible>Page.IsLoaded + !Page.IsSeries + !String.IsEmpty(Addon.Info(filmnerd.ready))</visible>
  <onclick>RunScript(filmnerd.show,$INFO[Page.Id])</onclick>
</control>
```

**With an icon.** For one of Realfin's own icons, swap `<label>` for `<icon size="28">film</icon>`, and make the width the same as the height.

For the clapperboard that Skimpy Pyjamas uses, copy the two pictures in [skin-icons](skin-icons) into your skin's folder. White shows normally, and black shows when the button's selected:

```xml
<control type="group">
  <width>64</width>
  <height>64</height>
  <visible>Page.IsLoaded + !Page.IsSeries + !String.IsEmpty(Addon.Info(filmnerd.ready))</visible>
  <control type="button" id="311">
    <width>64</width>
    <height>64</height>
    <radius>32</radius>
    <color>fill</color>
    <focuscolor>focus</focuscolor>
    <onclick>RunScript(filmnerd.show,$INFO[Page.Id])</onclick>
  </control>
  <control type="image">
    <left>14</left>
    <top>14</top>
    <width>36</width>
    <height>36</height>
    <texture>film-nerd-white.png</texture>
    <visible>!Control.HasFocus(311)</visible>
  </control>
  <control type="image">
    <left>14</left>
    <top>14</top>
    <width>36</width>
    <height>36</height>
    <texture>film-nerd-black.png</texture>
    <visible>Control.HasFocus(311)</visible>
  </control>
</control>
```

If the pictures don't show, use their full address instead: `file:///sdcard/Android/data/dev.realjf.tv/files/skins/your-skin/film-nerd-white.png`.

**Making it yours:**

- Change `311` to an `id` your window doesn't use. In the second example it's there three times.
- `fill`, `focus`, `text`, `onfocus` and `body` are Skimpy Pyjamas' names or similar. Use the colours and fonts from your own `<colors>` and `<fonts>`.
- To move or resize the picture, keep it centred: `left` and `top` are half of what's left after taking its size from the button's.

## Credits

Thanks to Doc, who makes Realfin, Viren, who makes [AIOStreams](https://github.com/Viren070/AIOStreams), and Din (Cedya), who makes [AIOMetadata](https://github.com/cedya77/aiometadata).

- Words from [Wikipedia](https://en.wikipedia.org) and its contributors, under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). They're shortened, and each film's article is named on its last page.
- Facts from [Wikidata](https://www.wikidata.org), under CC0.
- Release dates from [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB.
- Pictures from your own server.
