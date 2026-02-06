// Windows-compatible panel implementation
// Replaces macOS-specific NSPanel with standard window operations

use tauri::{Manager, Position, Size};

/// Initialize panel behavior for Windows
/// On Windows, we use a standard window instead of NSPanel
pub fn init(app_handle: &tauri::AppHandle) -> tauri::Result<()> {
    let window = app_handle.get_webview_window("main").ok_or(tauri::Error::WindowNotFound)?;

    // Set window to be always on top (similar to NSPanel behavior)
    window.set_always_on_top(true)?;

    Ok(())
}

/// Show the panel window and bring it to focus
pub fn show_panel(app_handle: &tauri::AppHandle) {
    if let Some(window) = app_handle.get_webview_window("main") {
        let _ = window.show();
        let _ = window.set_focus();
    }
}

/// Hide the panel window
pub fn hide_panel(app_handle: &tauri::AppHandle) {
    if let Some(window) = app_handle.get_webview_window("main") {
        let _ = window.hide();
    }
}

/// Check if panel is visible
pub fn is_panel_visible(app_handle: &tauri::AppHandle) -> bool {
    if let Some(window) = app_handle.get_webview_window("main") {
        window.is_visible().unwrap_or(false)
    } else {
        false
    }
}

/// Position the panel window near the tray icon
pub fn position_panel_at_tray_icon(
    app_handle: &tauri::AppHandle,
    icon_position: Position,
    icon_size: Size,
) {
    let Some(window) = app_handle.get_webview_window("main") else {
        return;
    };

    // Extract icon position (tray events emit physical coords)
    let (icon_phys_x, icon_phys_y) = match &icon_position {
        Position::Physical(pos) => (pos.x, pos.y),
        Position::Logical(pos) => (pos.x as i32, pos.y as i32),
    };

    // Find the monitor containing this physical position
    let monitors = match window.available_monitors() {
        Ok(m) => m,
        Err(_) => return,
    };

    let mut found_monitor = None;

    for m in monitors {
        let pos = m.position();
        let size = m.size();
        let x_in = icon_phys_x >= pos.x && icon_phys_x < pos.x + size.width as i32;
        let y_in = icon_phys_y >= pos.y && icon_phys_y < pos.y + size.height as i32;

        if x_in && y_in {
            found_monitor = Some(m);
            break;
        }
    }

    let Some(monitor) = found_monitor else {
        return;
    };

    let scale_factor = monitor.scale_factor();

    // Window size in physical pixels
    let window_size = match window.outer_size() {
        Ok(s) => s,
        Err(_) => return,
    };
    let window_width_phys = window_size.width as i32;
    let window_height_phys = window_size.height as i32;

    // Convert icon position/size to physical coordinates
    let (icon_phys_x, icon_phys_y, icon_width_phys, icon_height_phys) = match (icon_position, icon_size) {
        (Position::Physical(pos), Size::Physical(size)) => (pos.x, pos.y, size.width as i32, size.height as i32),
        (Position::Logical(pos), Size::Logical(size)) => (
            (pos.x * scale_factor) as i32,
            (pos.y * scale_factor) as i32,
            (size.width * scale_factor) as i32,
            (size.height * scale_factor) as i32,
        ),
        (Position::Physical(pos), Size::Logical(size)) => (
            pos.x,
            pos.y,
            (size.width * scale_factor) as i32,
            (size.height * scale_factor) as i32,
        ),
        (Position::Logical(pos), Size::Physical(size)) => (
            (pos.x * scale_factor) as i32,
            (pos.y * scale_factor) as i32,
            size.width as i32,
            size.height as i32,
        ),
    };

    // Position panel below and centered on the tray icon
    let icon_center_x_phys = icon_phys_x + (icon_width_phys / 2);
    let mut panel_x_phys = icon_center_x_phys - (window_width_phys / 2);

    // On Windows, taskbar is typically at the bottom, so position above the icon
    let screen_height = monitor.size().height as i32;
    let screen_y = monitor.position().y;

    // Determine if taskbar is at bottom (most common) or top
    let mut panel_y_phys = if icon_phys_y > screen_y + screen_height / 2 {
        // Taskbar at bottom - position window above the tray icon
        icon_phys_y - window_height_phys - 10
    } else {
        // Taskbar at top - position window below the tray icon
        icon_phys_y + icon_height_phys + 10
    };

    // Ensure window stays on screen
    let screen_x = monitor.position().x;
    let screen_width = monitor.size().width as i32;

    if panel_x_phys < screen_x {
        panel_x_phys = screen_x + 10;
    } else if panel_x_phys + window_width_phys > screen_x + screen_width {
        panel_x_phys = screen_x + screen_width - window_width_phys - 10;
    }

    let screen_bottom = screen_y + screen_height;
    if panel_y_phys < screen_y {
        panel_y_phys = screen_y + 10;
    } else if panel_y_phys + window_height_phys > screen_bottom {
        panel_y_phys = screen_bottom - window_height_phys - 10;
    }

    let final_pos = tauri::PhysicalPosition::new(panel_x_phys, panel_y_phys);
    let _ = window.set_position(final_pos);
}
