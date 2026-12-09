---
title: Topics
layout: default
slug: topics
permalink: /topics/
description: Browse all posts on Eek's Lab by topic and tag (AI, training runs, sci-fi, engineering, and experiments).
---

<div class="page-content wc-container">
  <h1>Topics</h1>
  <p class="category-intro">Browse technical notes, experiments, and sci-fi by topic.</p>

  {% assign all_topics = "" | split: "" %}
  {% for cat in site.categories %}
    {% assign all_topics = all_topics | push: cat[0] %}
  {% endfor %}
  {% for tag in site.tags %}
    {% assign all_topics = all_topics | push: tag[0] %}
  {% endfor %}
  {% assign all_topics = all_topics | uniq | sort %}

  <nav class="topic-cloud" aria-label="All topics">
    {% for topic in all_topics %}
      {% assign matched = "" | split: "" %}
      {% for post in site.posts %}
        {% if post.categories contains topic or post.tags contains topic %}
          {% assign matched = matched | push: post %}
        {% endif %}
      {% endfor %}
      <a class="topic-pill" href="#topic-{{ topic | slugify }}">
        {{ topic }} <span class="topic-count">{{ matched.size }}</span>
      </a>
    {% endfor %}
  </nav>

  {% for topic in all_topics %}
    <section class="topic-section" id="topic-{{ topic | slugify }}">
      <h2 class="archive-year">
        {{ topic }}
        {% if topic == 'sci-fi' %}<a class="topic-section-more" href="{{ site.baseurl }}/sci-fi/">View section &raquo;</a>{% endif %}
      </h2>
      <ul class="posts archive-list">
        {% for post in site.posts %}
          {% if post.categories contains topic or post.tags contains topic %}
          <li>
            <span class="archive-date">{{ post.date | date: "%b %Y" }}</span>
            <span class="archive-entry">
              <a href="{{ site.baseurl }}{{ post.url }}">{{ post.title }}</a>
            </span>
          </li>
          {% endif %}
        {% endfor %}
      </ul>
    </section>
  {% endfor %}
</div>
