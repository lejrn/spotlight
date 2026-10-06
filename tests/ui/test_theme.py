"""Tests for the color scheme and the theme setting"""

import time
from typing import Any

import pytest
from selenium.webdriver import ActionChains
from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webdriver import WebDriver

from .basic_actions import open_app
from .contrast import get_contrast_of, get_low_contrast_texts
from .helpers import (
    get_selected_count,
    get_table_cell,
    screenshot_exception,
    wait_for_tagged_element,
)


def get_color_scheme(driver: WebDriver) -> str:
    """get the color scheme the page is displayed in ('light' or 'dark')"""
    return driver.execute_script(  # type: ignore[no-any-return]
        "return document.documentElement.dataset.theme"
    )


def wait_for_color_scheme(driver: WebDriver, scheme: str, timeout: int = 10) -> None:
    """wait until the page is displayed in the color scheme"""
    start = time.time()
    while get_color_scheme(driver) != scheme:
        assert time.time() - start < timeout, (
            f"the page stays {get_color_scheme(driver)}"
        )
        time.sleep(0.2)


def get_background_brightness(driver: WebDriver) -> float:
    """get the brightness (0 to 255) of the background of the app"""
    red, green, blue = driver.execute_script(
        """
        const color = getComputedStyle(document.querySelector('main')).backgroundColor;
        return color.match(/[0-9.]+/g).slice(0, 3).map(Number);
        """
    )
    return (red + green + blue) / 3  # type: ignore[no-any-return]


def get_stored_theme(driver: WebDriver) -> str:
    """get the theme the browser keeps for the next start of the page"""
    return driver.execute_script(  # type: ignore[no-any-return]
        "return localStorage.getItem('spotlight.theme')"
    )


def emulate_system_color_scheme(driver: WebDriver, scheme: str) -> None:
    """let the browser ask for a color scheme, like the operating system does"""
    if pytest.browser_name != "chrome":  # type: ignore[attr-defined]
        pytest.skip("the color scheme of the system can only be emulated in chrome")
    driver.execute_cdp_cmd(  # type: ignore[attr-defined]
        "Emulation.setEmulatedMedia",
        {"features": [{"name": "prefers-color-scheme", "value": scheme}]},
    )


def choose_theme(driver: WebDriver, theme: str) -> None:
    """choose 'system', 'light' or 'dark' in the theme menu of the app bar"""
    wait_for_tagged_element(driver, "theme-dropdown").click()
    # the menu closes after the choice
    wait_for_tagged_element(driver, f"theme-{theme}").click()


def test_follows_color_scheme_of_system(
    webdriver: WebDriver,
    frontend_base_url: str,
    loaded_selection_example_dataset: Any,
    skip_tour: None,
) -> None:
    """
    test the page is dark or light as the system asks for, also while it is open
    """
    with screenshot_exception(webdriver):
        emulate_system_color_scheme(webdriver, "dark")
        open_app(webdriver, frontend_base_url)
        assert get_color_scheme(webdriver) == "dark"
        assert get_background_brightness(webdriver) < 64

        emulate_system_color_scheme(webdriver, "light")
        wait_for_color_scheme(webdriver, "light")
        assert get_background_brightness(webdriver) > 192


def test_chosen_theme_is_remembered(
    webdriver: WebDriver,
    frontend_base_url: str,
    loaded_selection_example_dataset: Any,
    skip_tour: None,
) -> None:
    """
    test a chosen theme is used instead of the color scheme of the system and
    is still there after reloading the app
    """
    with screenshot_exception(webdriver):
        emulate_system_color_scheme(webdriver, "light")
        open_app(webdriver, frontend_base_url)
        assert get_color_scheme(webdriver) == "light"

        choose_theme(webdriver, "dark")
        wait_for_color_scheme(webdriver, "dark")
        assert get_background_brightness(webdriver) < 64
        # the browser keeps the theme too, so that the page starts in it
        time.sleep(0.5)
        assert get_stored_theme(webdriver) == "dark"
        # the system changes, but the choice stays
        emulate_system_color_scheme(webdriver, "dark")
        emulate_system_color_scheme(webdriver, "light")
        time.sleep(0.5)
        assert get_color_scheme(webdriver) == "dark"

        open_app(webdriver, frontend_base_url)
        assert get_color_scheme(webdriver) == "dark"

        # light, although the system asks for dark
        choose_theme(webdriver, "light")
        wait_for_color_scheme(webdriver, "light")
        emulate_system_color_scheme(webdriver, "dark")
        open_app(webdriver, frontend_base_url)
        assert get_color_scheme(webdriver) == "light"

        # the system again
        choose_theme(webdriver, "system")
        wait_for_color_scheme(webdriver, "dark")


def test_texts_are_readable_in_dark(
    webdriver: WebDriver,
    frontend_base_url: str,
    loaded_selection_example_dataset: Any,
    skip_tour: None,
) -> None:
    """
    test the texts of the table and its menus have enough contrast (WCAG AA) in the dark theme
    """
    with screenshot_exception(webdriver):
        open_app(webdriver, frontend_base_url)
        choose_theme(webdriver, "dark")
        wait_for_color_scheme(webdriver, "dark")

        get_table_cell(webdriver, 3).click()
        assert get_selected_count(webdriver) == 1
        # the colors change with a transition
        time.sleep(1.0)
        assert get_low_contrast_texts(webdriver) == []

        # open a menu, it is a popup
        wait_for_tagged_element(webdriver, "theme-dropdown").click()
        wait_for_tagged_element(webdriver, "theme-system")
        time.sleep(1.0)
        assert get_low_contrast_texts(webdriver) == []


def test_hovered_controls_are_readable_in_dark(
    webdriver: WebDriver,
    frontend_base_url: str,
    loaded_selection_example_dataset: Any,
    skip_tour: None,
) -> None:
    """
    test the texts stay readable (WCAG AA) while the mouse is over a button of the bars at
    the top of the app, where the colors of the buttons change
    """
    with screenshot_exception(webdriver):
        open_app(webdriver, frontend_base_url)
        choose_theme(webdriver, "dark")
        wait_for_color_scheme(webdriver, "dark")
        time.sleep(1.0)

        controls = [
            control
            for control in webdriver.find_elements(by=By.CSS_SELECTOR, value="button")
            if control.is_displayed()
            and control.is_enabled()
            and control.location["y"] < 140
        ]
        assert len(controls) > 3
        unreadable = []
        for control in controls:
            ActionChains(webdriver).move_to_element(control).perform()
            # the colors change with a transition
            time.sleep(0.5)
            unreadable += get_low_contrast_texts(webdriver)
        assert unreadable == []


def test_placeholders_are_readable_in_dark(
    webdriver: WebDriver,
    frontend_base_url: str,
    loaded_selection_example_dataset: Any,
    skip_tour: None,
) -> None:
    """
    test the placeholder of an input has enough contrast to its background (WCAG AA)
    """
    with screenshot_exception(webdriver):
        open_app(webdriver, frontend_base_url)
        choose_theme(webdriver, "dark")
        wait_for_color_scheme(webdriver, "dark")
        webdriver.execute_script(
            """
            const input = document.createElement('input');
            input.id = 'placeholder-probe';
            input.placeholder = 'Search';
            document.querySelector('main').appendChild(input);
            """
        )
        assert (
            get_contrast_of(webdriver, "#placeholder-probe", "color", "::placeholder")
            >= 4.5
        )


def test_close_icon_of_the_selected_tab_is_visible_in_dark(
    webdriver: WebDriver,
    frontend_base_url: str,
    loaded_selection_example_dataset: Any,
    skip_tour: None,
) -> None:
    """
    test the icon that closes the selected tab of the layout stands out from its
    background (WCAG AA for the parts of a control: 3)
    """
    icon = (
        ".flexlayout__tab_button--selected .flexlayout__tab_button_trailing "
        "path:nth-of-type(2)"
    )
    with screenshot_exception(webdriver):
        open_app(webdriver, frontend_base_url)
        choose_theme(webdriver, "dark")
        wait_for_color_scheme(webdriver, "dark")
        time.sleep(1.0)
        assert get_contrast_of(webdriver, icon, "fill") >= 3
