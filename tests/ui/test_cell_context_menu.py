"""Tests for the context menu of table cells"""

import time
from typing import Any

from selenium.webdriver import ActionChains
from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webdriver import WebDriver

from .basic_actions import ctrl_click, get_copied_texts, open_app, record_clipboard
from .example_tables import selection_example_ids, selection_example_texts
from .helpers import (
    get_column_index,
    get_tab,
    get_table_cell,
    get_table_header,
    screenshot_exception,
    wait_for_text_element,
)


def test_copy_cell_value_in_selected_view(
    webdriver: WebDriver,
    frontend_base_url: str,
    loaded_selection_example_dataset: Any,
    skip_tour: None,
) -> None:
    """
    test the copied text of a cell is the text of that cell when the table shows only
    the selected rows, so that the row of the view is not the row of the dataset
    """
    ids = selection_example_ids(40)
    with screenshot_exception(webdriver):
        open_app(webdriver, frontend_base_url)

        ctrl_click(webdriver, get_table_cell(webdriver, 7))
        ctrl_click(webdriver, get_table_cell(webdriver, 3))
        get_tab(webdriver, "Selected").click()

        cell = get_table_cell(webdriver, 1, get_column_index(webdriver, "id"))
        assert cell.text == ids[3]

        record_clipboard(webdriver)
        ActionChains(webdriver).context_click(cell).perform()
        wait_for_text_element(webdriver, "Copy Cell Value").click()
        time.sleep(0.5)
        assert get_copied_texts(webdriver) == [ids[3]]


def test_copy_values_of_selected_rows_in_table_order(
    webdriver: WebDriver,
    frontend_base_url: str,
    loaded_selection_example_dataset: Any,
    skip_tour: None,
) -> None:
    """
    test the context menu of a column copies its values for the selected rows, one per line,
    in the order of the table: the order of the dataset, or the sorting
    """
    ids = selection_example_ids(40)
    with screenshot_exception(webdriver):
        open_app(webdriver, frontend_base_url)

        for row in (7, 3, 12):
            ctrl_click(webdriver, get_table_cell(webdriver, row))
        record_clipboard(webdriver)

        ActionChains(webdriver).context_click(
            get_table_header(webdriver, "id")
        ).perform()
        wait_for_text_element(webdriver, "Copy Values of Selected Rows (3)").click()
        time.sleep(0.5)
        assert get_copied_texts(webdriver) == ["\n".join([ids[3], ids[7], ids[12]])]

        # sort by the numbers of the rows: 28 (row 12), 433 (row 7), 757 (row 3)
        get_table_header(webdriver, "number").click()
        ActionChains(webdriver).context_click(
            get_table_header(webdriver, "id")
        ).perform()
        wait_for_text_element(webdriver, "Copy Values of Selected Rows (3)").click()
        time.sleep(0.5)
        assert get_copied_texts(webdriver)[-1] == "\n".join([ids[12], ids[7], ids[3]])


def test_copy_values_of_selected_rows_in_the_order_of_the_selected_view(
    webdriver: WebDriver,
    frontend_base_url: str,
    loaded_selection_example_dataset: Any,
    skip_tour: None,
) -> None:
    """
    test the values are copied in the order the Selected tab lists the rows (the order
    the rows were selected in, or the sorting), while the other tabs list them by their
    place in the dataset
    """
    ids = selection_example_ids(40)
    with screenshot_exception(webdriver):
        open_app(webdriver, frontend_base_url)

        for row in (7, 3, 12):
            ctrl_click(webdriver, get_table_cell(webdriver, row))
        get_tab(webdriver, "Selected").click()
        id_column = get_column_index(webdriver, "id")
        assert [get_table_cell(webdriver, row, id_column).text for row in range(3)] == [
            ids[7],
            ids[3],
            ids[12],
        ]

        record_clipboard(webdriver)
        ActionChains(webdriver).context_click(
            get_table_header(webdriver, "id")
        ).perform()
        wait_for_text_element(webdriver, "Copy Values of Selected Rows (3)").click()
        time.sleep(0.5)
        assert get_copied_texts(webdriver) == ["\n".join([ids[7], ids[3], ids[12]])]

        # a sorting decides, as it does for the rows of the tab
        get_table_header(webdriver, "number").click()
        ActionChains(webdriver).context_click(
            get_table_header(webdriver, "id")
        ).perform()
        wait_for_text_element(webdriver, "Copy Values of Selected Rows (3)").click()
        time.sleep(0.5)
        assert get_copied_texts(webdriver)[-1] == "\n".join([ids[12], ids[7], ids[3]])

        # the All tab lists the rows by their place in the dataset
        get_table_header(webdriver, "number").click()  # descending
        get_table_header(webdriver, "number").click()  # no sorting
        get_tab(webdriver, "All").click()
        ActionChains(webdriver).context_click(
            get_table_header(webdriver, "id")
        ).perform()
        wait_for_text_element(webdriver, "Copy Values of Selected Rows (3)").click()
        time.sleep(0.5)
        assert get_copied_texts(webdriver)[-1] == "\n".join([ids[3], ids[7], ids[12]])


def test_copy_values_of_selected_rows_copies_the_full_texts(
    webdriver: WebDriver,
    frontend_base_url: str,
    loaded_selection_example_dataset: Any,
    skip_tour: None,
) -> None:
    """
    test the context menu of a cell copies the long texts of the selected rows in full,
    and a line break in a text does not make another line
    """
    texts = selection_example_texts(40)
    assert len(texts[3]) > 100
    assert "\n" in texts[5]
    with screenshot_exception(webdriver):
        open_app(webdriver, frontend_base_url)

        ctrl_click(webdriver, get_table_cell(webdriver, 3))
        ctrl_click(webdriver, get_table_cell(webdriver, 5))
        record_clipboard(webdriver)

        note_column = get_column_index(webdriver, "note")
        ActionChains(webdriver).context_click(
            get_table_cell(webdriver, 0, note_column)
        ).perform()
        wait_for_text_element(webdriver, "Copy Values of Selected Rows (2)").click()
        time.sleep(1)
        assert get_copied_texts(webdriver) == [
            "\n".join([texts[3], texts[5].replace("\n", " ")])
        ]


def test_copy_values_of_selected_rows_copies_long_texts_with_emoji_in_full(
    webdriver: WebDriver,
    frontend_base_url: str,
    loaded_selection_example_dataset: Any,
    skip_tour: None,
) -> None:
    """
    test a long text with emoji is copied in full, although the backend counts its
    length in characters and the table in UTF-16 code units
    """
    texts = selection_example_texts(40)
    assert len(texts[9]) > 100
    assert "\U0001f600" in texts[9]
    with screenshot_exception(webdriver):
        open_app(webdriver, frontend_base_url)

        ctrl_click(webdriver, get_table_cell(webdriver, 9))
        record_clipboard(webdriver)

        ActionChains(webdriver).context_click(
            get_table_header(webdriver, "note")
        ).perform()
        wait_for_text_element(webdriver, "Copy Values of Selected Rows (1)").click()
        time.sleep(1)
        assert get_copied_texts(webdriver) == [texts[9]]


def test_copy_values_of_selected_rows_needs_selected_rows(
    webdriver: WebDriver,
    frontend_base_url: str,
    loaded_selection_example_dataset: Any,
    skip_tour: None,
) -> None:
    """
    test copying the values of the selected rows is disabled while no row is selected
    """
    with screenshot_exception(webdriver):
        open_app(webdriver, frontend_base_url)

        ActionChains(webdriver).context_click(get_table_cell(webdriver, 0)).perform()
        entry = wait_for_text_element(webdriver, "Copy Values of Selected Rows")
        assert not entry.find_element(by=By.XPATH, value="./..").is_enabled()
