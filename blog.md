---
title: Eek's Archive
layout: default
slug: blog
permalink: /blog/
description: Complete archive of training runs, ideas, wild experiments and sci-fi stories on Eek's Lab.
---

<div class="page-content wc-container">
  <h1>Blog Archive</h1>

  {% assign all_topics = "" | split: "" %}
  {% for cat in site.categories %}
    {% assign all_topics = all_topics | push: cat[0] %}
  {% endfor %}
  {% for tag in site.tags %}
    {% assign all_topics = all_topics | push: tag[0] %}
  {% endfor %}
  {% assign all_topics = all_topics | uniq | sort %}

  {% if all_topics.size > 0 %}
  <nav class="topic-cloud archive-topics" aria-label="Browse by topic">
    {% for topic in all_topics %}
      {% if topic == 'sci-fi' %}
        <a class="topic-pill topic-pill-accent" href="{{ site.baseurl }}/sci-fi/">{{ topic }}</a>
      {% else %}
        <a class="topic-pill" href="{{ site.baseurl }}/topics/#topic-{{ topic | slugify }}">{{ topic }}</a>
      {% endif %}
    {% endfor %}
  </nav>
  {% endif %}

  {% assign year = "" %}
  {% for post in site.posts %}
    {% capture currentyear %}{{ post.date | date: "%Y" }}{% endcapture %}
    {% if currentyear != year %}
      {% unless forloop.first %}</ul>{% endunless %}
      <h2 class="archive-year">{{ currentyear }}</h2>
      <ul class="posts archive-list">
      {% assign year = currentyear %}
    {% endif %}
    <li>
      <span class="archive-date">{{ post.date | date: "%b %d" }}</span>
      <span class="archive-entry">
        <a href="{{ site.baseurl }}{{ post.url }}">{{ post.title }}</a>
        {% if post.categories contains 'sci-fi' %}<a href="{{ site.baseurl }}/sci-fi/" class="archive-tag">sci-fi</a>{% endif %}
      </span>
    </li>
    {% if forloop.last %}</ul>{% endif %}
  {% endfor %}
</div>
