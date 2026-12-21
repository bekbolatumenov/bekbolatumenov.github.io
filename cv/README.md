# Bekbolat Umenov

[English PDF](https://bekbolatumenov.github.io/cv/Bekbolat_Umenov_CV_EN.pdf) · [Резюме на русском](https://bekbolatumenov.github.io/cv/Bekbolat_Umenov_CV_RU.pdf)

## Editing the CV

[English](Bekbolat_Umenov_CV_EN.md) and [Russian](Bekbolat_Umenov_CV_RU.md) are the two source files. Keep shared facts in sync across languages. Each paragraph, job heading, skill or bullet occupies a single line. Keep the four Markdown contact links together.

A push to `main` builds both PDFs and the website in [GitHub Actions](https://github.com/bekbolatumenov/bekbolatumenov.github.io/actions/workflows/pages.yml). The profile and website use the same two PDF URLs. If either version fails validation, the previous deployment stays online.

## Preview

Run from the repository root in a Python 3.12 virtual environment.

```sh
python -m pip install -r tools/requirements.txt
python tools/build_cv.py
```

The generated PDFs appear next to the Markdown files and are ignored by Git. The build verifies A4 page fit, extracted text and contact links. The [Carlito fonts](https://github.com/google/fonts/tree/main/ofl/carlito) are included under the [SIL Open Font License](../tools/fonts/OFL.txt).
