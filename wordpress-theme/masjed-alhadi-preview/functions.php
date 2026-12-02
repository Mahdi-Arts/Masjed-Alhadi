<?php
/** Local preview child theme for Masjed Alhadi. */
if ( ! defined( 'ABSPATH' ) ) { exit; }
function mha_preview_enqueue_styles() {
    $base = get_stylesheet_directory_uri() . '/assets/';
    $theme_css = get_stylesheet_directory() . '/assets/site.css';
    $font_css = get_stylesheet_directory() . '/assets/fonts.css';
    wp_enqueue_style( 'mha-preview-fonts', $base . 'fonts.css', array(), file_exists( $font_css ) ? (string) filemtime( $font_css ) : '0.1.0' );
    wp_enqueue_style( 'mha-preview-site', $base . 'site.css', array( 'mha-preview-fonts' ), file_exists( $theme_css ) ? (string) filemtime( $theme_css ) : '0.1.0' );
}
add_action( 'wp_enqueue_scripts', 'mha_preview_enqueue_styles', 99 );
function mha_preview_editor_styles() { add_editor_style( 'assets/fonts.css' ); }
add_action( 'after_setup_theme', 'mha_preview_editor_styles', 20 );
