---
layout: project
title: "Emotion Analyzer"
excerpt: "A Streamlit application for analyzing emotions and sentiment in text using pre-trained transformer models."
technologies: "Python, Streamlit, Hugging Face Transformers, Plotly"
status: "Completed"
tags: 
  - Natural Language Processing
  - Machine Learning
  - Text Analysis
  - Web Application
github_url: "https://github.com/xoelrdgz/emotion_analyzer"
terminal_title: xoelrdgz@github:~/projects/emotion_analyzer
terminal_path: ~/projects/emotion_analyzer
terminal_command: cat emotion_analyzer.md
---

## Features

- Dual analysis: emotions + sentiment.
- Clean and interactive UI with Streamlit.
- Adjustable threshold for emotion detection.
- Simple history of recent analyses.
- Visual results with bar and radar charts.
- Support for .txt file uploads.

The goal of Emotion Analyzer is to make it easy to explore the emotional tone of text. By using Hugging Face transformer models, it can detect multiple emotions and give a quick sentiment overview in just a few clicks.

## Technical Details

The app is built around an EmotionAnalyzer class that loads two transformer models: one for emotions and another for sentiment. Models are cached locally so they load faster after the first use.

The frontend is done with Streamlit, where users can type or upload text, adjust settings, and see results through interactive charts built with Plotly. The design is modular: backend for analysis, frontend for interaction.

## Challenges and Solutions

Working with large models was the biggest challenge, especially on limited hardware. To make it smoother, I added local caching and limits on text length.

Another challenge was making results easy to interpret. I solved this by normalizing outputs into simple categories and building visualizations that adapt to the number of detected emotions.

## Lessons Learned

This project gave me hands-on experience with transformer models in a real application. I learned a lot about managing resources, improving user experience, and making sure errors are handled clearly.

It also showed me the power of Streamlit for prototyping and how much a good UI can improve accessibility to complex AI models. Overall, Emotion Analyzer was a great first step into combining NLP, visualization, and web development.
