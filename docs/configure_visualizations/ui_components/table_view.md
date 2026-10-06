---
tags: []
id: data-table
sidebar_position: 40
slug: /docs/custom-visualizations/ui-components/data-table
---

# Data Table

The Table View is used to display all datapoints, that can be found in the dataset.
Each datapoint is displayed in a single row with each of its attributes in a separate column.

Columns visibility can be adjusted via the settings menu located in the right top corner of the **data table**.

<video controls muted loop playsinline preload="metadata" poster="../../../assets/data/docs/ui-components/table-view/visibility-720.jpg">
  <source src="../../../assets/data/docs/ui-components/table-view/visibility-720.webm" type="video/webm" />
  <source src="../../../assets/data/docs/ui-components/table-view/visibility-720.mp4" type="video/mp4" />
</video>

_fsd50k_ - change column visibility in the **table view**

At the top of the **data table**, 3 Tabs are available in order to control what the **data table** is displaying.
All, Filtered and Selected, where All will simply show all available datapoints,
Filtered will only show datapoints that have not been excluded via Filters and Selected displays all selected datapoints.

<video controls muted loop playsinline preload="metadata" poster="../../../assets/data/docs/ui-components/table-view/tabs-720.jpg">
  <source src="../../../assets/data/docs/ui-components/table-view/tabs-720.webm" type="video/webm" />
  <source src="../../../assets/data/docs/ui-components/table-view/tabs-720.mp4" type="video/mp4" />
</video>

_fsd50k_ - navigate the **data table`s** tabs

## Ordering

There are two kinds of orderings in the **data table**. Row ordering and Column ordering.

Row ordering can be controlled by clicking on the column header. A sorting indicator will be displayed in the header column.
By repeatedly clicking the header, the sorting is toggled.

In order to apply multiple orderings simply hold `ctrl` and add more columns to the ordering by clicking on their headers.
The last added ordering takes precedence over other orderings.

Column ordering can be controlled via the order attribute defined while appending a column in backstage.

### Importance

In order to help in the identification of possibly relevant rows regarding a group of selected rows,
we calculate an indicator, that tries to emphasise important columns. The importance of a column is
calculated by comparing the value distribution of all selected rows to the value distribution of all filtered rows.

In the `settings` the columns can be ordered by their calculated relevance.

## Creating Rows and Columns

A new column can be created by clicking on the `Add Column` button.
In order to create a new row duplicate an existing row by right clicking on it and selecting `Duplicate Row`.

<video controls muted loop playsinline preload="metadata" poster="../../../assets/data/docs/ui-components/table-view/create-720.jpg">
  <source src="../../../assets/data/docs/ui-components/table-view/create-720.webm" type="video/webm" />
  <source src="../../../assets/data/docs/ui-components/table-view/create-720.mp4" type="video/mp4" />
</video>

_fsd50k_ - create new columns/rows in the **data table`s**

## Deleting Rows and Columns

Rows and columns can be deleted via the context menu that can be made visible by right clicking on a row or column.

<video controls muted loop playsinline preload="metadata" poster="../../../assets/data/docs/ui-components/table-view/delete-720.jpg">
  <source src="../../../assets/data/docs/ui-components/table-view/delete-720.webm" type="video/webm" />
  <source src="../../../assets/data/docs/ui-components/table-view/delete-720.mp4" type="video/mp4" />
</video>

_fsd50k_ - create new columns in the **data table`s**

## Editing

To edit a single cell simply click on a selected cell and the editing dialog will appear.
To accept an edit hit enter. To cancel an edit simply click somewhere else in the data table or hit esc.

In order to edit multiple or all cells, the context menu can be made visible by right clicking on one of the cells to be edited.

At the moment most of the available scalar columns can be edited.

<video controls muted loop playsinline preload="metadata" poster="../../../assets/data/docs/ui-components/table-view/editing-720.jpg">
  <source src="../../../assets/data/docs/ui-components/table-view/editing-720.webm" type="video/webm" />
  <source src="../../../assets/data/docs/ui-components/table-view/editing-720.mp4" type="video/mp4" />
</video>

_fsd50k_ - edit cells in the **data table`s**

## Filtering

By using the context menu you can directly filter the data table by the selected cell.

<video controls muted loop playsinline preload="metadata" poster="../../../assets/data/docs/ui-components/table-view/filtering-720.jpg">
  <source src="../../../assets/data/docs/ui-components/table-view/filtering-720.webm" type="video/webm" />
  <source src="../../../assets/data/docs/ui-components/table-view/filtering-720.mp4" type="video/mp4" />
</video>

_fsd50k_ - edit cells in the **data table`s**

## Copying Values

The context menu of a cell has the entry `Copy Cell Value`, the context menu of a column header the entry `Copy Column Name`.

In order to copy the values of a column for all selected rows, right click on a cell of the column or on its header and select `Copy Values of Selected Rows`.
The values are copied as text, one value per line, in the order of the **data table**: the rows are ordered by the sorting that is applied in the table, and by their position in the dataset if the table is not sorted.
In the `Selected` tab the rows that the sorting does not tell apart (all of them if the table is not sorted) stay in the order in which they were selected, as the tab lists them.
Missing values are copied as empty lines, categories by their name, and a line break inside of a text is replaced by a space, so that every row stays in a line of its own.
Long texts are copied in full.

The values of text, number, boolean, date and category columns can be copied.
A date is copied in ISO 8601 format in the time zone of the browser, with its offset from UTC (for example `2026-03-01T00:01:00+01:00`), so it shows the day and the time the table shows.
Rows can be selected in the table and in the plots, for example with `ctrl` and `shift` click, a rectangle or a lasso.

## Exporting Rows

The selected rows can be saved as a CSV file with the `Export` button at the top right of the **data table**, next to the visibility settings.
The file has a column for every visible column of the **data table** and a row for every selected row, in the order of the table (see [Copying Values](#copying-values)).
The first row holds the column names.

Columns of text, number, boolean, date and category values are exported, in the order they have in the **data table**.
Other columns, like images, audio, video, arrays and embeddings, are left out.
The file is encoded in UTF-8, without a byte order mark, and follows RFC 4180: a value with a comma, a quote or a line break is put in quotes, and a quote in it is doubled.
Dates are written in ISO 8601 in the time zone of the browser, with the offset from UTC, categories by their name, missing values as empty fields, and long texts in full.
Numbers have the precision they have in the **data table**, a float has 32 bits.

Values are written as they are.
A spreadsheet application may read a value that starts with `=`, `+`, `-` or `@` as a formula, and some need the file to be imported as UTF-8 (without it, letters outside ASCII are shown wrong).
Exporting many rows with long texts can take a while, a message is shown meanwhile.

The `Export` button is disabled while no row is selected.
