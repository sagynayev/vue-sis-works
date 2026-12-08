export const books = [
  [1, 'Pride and Prejudice', 'Jane Austen', 'Classic fiction', 1813, 'Elizabeth Bennet questions first impressions as her family navigates expectations around marriage.', 1342],
  [2, 'Frankenstein', 'Mary Shelley', 'Science fiction', 1818, 'A young scientist creates a living being and struggles with his responsibility for what follows.', 41445],
  [3, 'The Time Machine', 'H. G. Wells', 'Science fiction', 1895, 'A traveller builds a machine that takes him into the distant future.', 35],
  [4, 'Little Women', 'Louisa May Alcott', 'Classic fiction', 1868, 'Four sisters grow up together and each discovers what she wants from life.', 514],
  [5, 'The Hound of the Baskervilles', 'Arthur Conan Doyle', 'Mystery', 1902, 'Sherlock Holmes investigates a family legend on the foggy Devon moors.', 2852],
  [6, 'The Secret Garden', 'Frances Hodgson Burnett', 'Children’s fiction', 1911, 'A lonely girl discovers a locked garden and brings it back to life with two friends.', 17396],
  [7, 'The Adventures of Sherlock Holmes', 'Arthur Conan Doyle', 'Mystery', 1892, 'Twelve cases follow Sherlock Holmes and Dr. Watson through Victorian London and beyond.', 1661],
  [8, 'Alice’s Adventures in Wonderland', 'Lewis Carroll', 'Children’s fiction', 1865, 'Alice follows a white rabbit into a world of curious creatures and strange rules.', 11],
].map(([id, title, author, category, year, description, ebookId]) => ({
  id, title, author, category, year, description,
  readingUrl: 'https://www.gutenberg.org/cache/epub/' + ebookId + '/pg' + ebookId + '-images.html',
}))
