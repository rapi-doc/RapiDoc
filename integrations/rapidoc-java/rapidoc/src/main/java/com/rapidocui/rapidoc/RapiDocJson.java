package com.rapidocui.rapidoc;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * The JSON the contract needs, with no library: a parser that gives {@code Map}, {@code List},
 * {@code String}, {@code BigDecimal}, {@code Boolean} and {@code null}, and a writer that writes what
 * JavaScript's {@code JSON.stringify} writes. Jackson's writer is not used: it is not on every class path
 * (Spring Boot 4 moved to Jackson 3, many apps still carry Jackson 2), and the pages need non-ASCII written
 * as it is and whole numbers without a fraction.
 */
public final class RapiDocJson {

	private RapiDocJson() {
	}

	/** Parses JSON text. Objects keep their key order. */
	public static Object parse(String text) {
		Parser parser = new Parser(text);
		parser.skipWhitespace();
		Object value = parser.value();
		parser.skipWhitespace();
		if (parser.pos != text.length()) {
			throw parser.error("unexpected text after the JSON value");
		}
		return value;
	}

	/**
	 * Compact JSON, as {@code JSON.stringify} writes it: no whitespace, non-ASCII as it is, a whole number
	 * without a fraction. Maps, lists, arrays, strings, numbers, booleans and null are written; a
	 * {@link CharSequence} is a string.
	 */
	public static String write(Object value) {
		StringBuilder out = new StringBuilder();
		write(out, value);
		return out.toString();
	}

	private static void write(StringBuilder out, Object value) {
		if (value == null) {
			out.append("null");
		}
		else if (value instanceof CharSequence text) {
			writeString(out, text.toString());
		}
		else if (value instanceof Boolean flag) {
			out.append(flag);
		}
		else if (value instanceof Number number) {
			out.append(number(number));
		}
		else if (value instanceof Map<?, ?> map) {
			out.append('{');
			boolean first = true;
			for (Map.Entry<?, ?> entry : map.entrySet()) {
				if (!first) {
					out.append(',');
				}
				first = false;
				writeString(out, String.valueOf(entry.getKey()));
				out.append(':');
				write(out, entry.getValue());
			}
			out.append('}');
		}
		else if (value instanceof Collection<?> list) {
			out.append('[');
			boolean first = true;
			for (Object item : list) {
				if (!first) {
					out.append(',');
				}
				first = false;
				write(out, item);
			}
			out.append(']');
		}
		else if (value instanceof Object[] array) {
			write(out, List.of(array));
		}
		else {
			throw new IllegalArgumentException("RapiDoc: cannot write a " + value.getClass().getName() + " as JSON");
		}
	}

	/**
	 * A number as JavaScript writes it: {@code 2.0} is {@code 2}, {@code 1.5} stays {@code 1.5}, and very large
	 * or very small numbers use an exponent ({@code 1e+21}, {@code 1e-7}).
	 */
	public static String number(Number number) {
		if (number instanceof Double || number instanceof Float) {
			double d = number.doubleValue();
			if (Double.isNaN(d) || Double.isInfinite(d)) {
				return "null";
			}
		}
		BigDecimal decimal = decimal(number);
		if (decimal.signum() == 0) {
			return "0";
		}
		decimal = decimal.stripTrailingZeros();
		BigDecimal magnitude = decimal.abs();
		if (magnitude.compareTo(new BigDecimal("1e21")) < 0 && magnitude.compareTo(new BigDecimal("1e-6")) >= 0) {
			return decimal.toPlainString();
		}
		// JavaScript's exponent form: digits with one before the point, then e+N or e-N
		String digits = decimal.unscaledValue().abs().toString();
		int exponent = digits.length() - 1 - decimal.scale();
		StringBuilder out = new StringBuilder();
		if (decimal.signum() < 0) {
			out.append('-');
		}
		out.append(digits.charAt(0));
		if (digits.length() > 1) {
			out.append('.').append(digits, 1, digits.length());
		}
		out.append('e').append(exponent < 0 ? "-" : "+").append(Math.abs(exponent));
		return out.toString();
	}

	private static BigDecimal decimal(Number number) {
		if (number instanceof BigDecimal decimal) {
			return decimal;
		}
		if (number instanceof BigInteger integer) {
			return new BigDecimal(integer);
		}
		if (number instanceof Double || number instanceof Float) {
			// The shortest decimal that reads back as the same double, as JavaScript writes it
			return new BigDecimal(Double.toString(number.doubleValue()));
		}
		return BigDecimal.valueOf(number.longValue());
	}

	private static void writeString(StringBuilder out, String text) {
		out.append('"');
		for (int i = 0; i < text.length(); i++) {
			char c = text.charAt(i);
			switch (c) {
				case '"' -> out.append("\\\"");
				case '\\' -> out.append("\\\\");
				case '\b' -> out.append("\\b");
				case '\f' -> out.append("\\f");
				case '\n' -> out.append("\\n");
				case '\r' -> out.append("\\r");
				case '\t' -> out.append("\\t");
				default -> {
					if (c < 0x20) {
						hex(out, c);
					}
					else if (Character.isHighSurrogate(c) && i + 1 < text.length()
							&& Character.isLowSurrogate(text.charAt(i + 1))) {
						out.append(c).append(text.charAt(++i));
					}
					else if (Character.isSurrogate(c)) {
						// A lone surrogate, written as an escape as JSON.stringify does
						hex(out, c);
					}
					else {
						out.append(c);
					}
				}
			}
		}
		out.append('"');
	}

	private static void hex(StringBuilder out, char c) {
		out.append("\\u");
		String hex = Integer.toHexString(c);
		out.append("0".repeat(4 - hex.length())).append(hex);
	}

	private static final class Parser {

		private final String text;

		private int pos;

		Parser(String text) {
			this.text = text;
		}

		IllegalArgumentException error(String message) {
			return new IllegalArgumentException("RapiDoc: invalid JSON at character " + pos + ": " + message);
		}

		void skipWhitespace() {
			while (pos < text.length()) {
				char c = text.charAt(pos);
				if (c == ' ' || c == '\t' || c == '\n' || c == '\r') {
					pos++;
				}
				else {
					return;
				}
			}
		}

		Object value() {
			if (pos >= text.length()) {
				throw error("unexpected end");
			}
			char c = text.charAt(pos);
			switch (c) {
				case '{':
					return object();
				case '[':
					return array();
				case '"':
					return string();
				case 't':
					return literal("true", Boolean.TRUE);
				case 'f':
					return literal("false", Boolean.FALSE);
				case 'n':
					return literal("null", null);
				default:
					if (c == '-' || (c >= '0' && c <= '9')) {
						return number();
					}
					throw error("unexpected '" + c + "'");
			}
		}

		private Object literal(String word, Object value) {
			if (!text.startsWith(word, pos)) {
				throw error("expected " + word);
			}
			pos += word.length();
			return value;
		}

		private Map<String, Object> object() {
			Map<String, Object> map = new LinkedHashMap<>();
			pos++;
			skipWhitespace();
			if (peek() == '}') {
				pos++;
				return map;
			}
			while (true) {
				skipWhitespace();
				if (peek() != '"') {
					throw error("expected a property name");
				}
				String key = string();
				skipWhitespace();
				expect(':');
				skipWhitespace();
				map.put(key, value());
				skipWhitespace();
				char c = next();
				if (c == '}') {
					return map;
				}
				if (c != ',') {
					throw error("expected ',' or '}'");
				}
			}
		}

		private List<Object> array() {
			List<Object> list = new ArrayList<>();
			pos++;
			skipWhitespace();
			if (peek() == ']') {
				pos++;
				return list;
			}
			while (true) {
				skipWhitespace();
				list.add(value());
				skipWhitespace();
				char c = next();
				if (c == ']') {
					return list;
				}
				if (c != ',') {
					throw error("expected ',' or ']'");
				}
			}
		}

		private String string() {
			pos++;
			StringBuilder out = new StringBuilder();
			while (true) {
				char c = next();
				if (c == '"') {
					return out.toString();
				}
				if (c < 0x20) {
					throw error("control character in a string");
				}
				if (c != '\\') {
					out.append(c);
					continue;
				}
				char escape = next();
				switch (escape) {
					case '"' -> out.append('"');
					case '\\' -> out.append('\\');
					case '/' -> out.append('/');
					case 'b' -> out.append('\b');
					case 'f' -> out.append('\f');
					case 'n' -> out.append('\n');
					case 'r' -> out.append('\r');
					case 't' -> out.append('\t');
					case 'u' -> {
						if (pos + 4 > text.length()) {
							throw error("short \\u escape");
						}
						try {
							out.append((char) Integer.parseInt(text.substring(pos, pos + 4), 16));
						}
						catch (NumberFormatException ex) {
							throw error("bad \\u escape");
						}
						pos += 4;
					}
					default -> throw error("bad escape");
				}
			}
		}

		private BigDecimal number() {
			int start = pos;
			if (peek() == '-') {
				pos++;
			}
			digits();
			if (pos < text.length() && text.charAt(pos) == '.') {
				pos++;
				digits();
			}
			if (pos < text.length() && (text.charAt(pos) == 'e' || text.charAt(pos) == 'E')) {
				pos++;
				if (pos < text.length() && (text.charAt(pos) == '+' || text.charAt(pos) == '-')) {
					pos++;
				}
				digits();
			}
			try {
				return new BigDecimal(text.substring(start, pos));
			}
			catch (NumberFormatException ex) {
				throw error("bad number");
			}
		}

		private void digits() {
			int start = pos;
			while (pos < text.length() && Character.isDigit(text.charAt(pos)) && text.charAt(pos) < 128) {
				pos++;
			}
			if (pos == start) {
				throw error("expected a digit");
			}
		}

		private char peek() {
			if (pos >= text.length()) {
				throw error("unexpected end");
			}
			return text.charAt(pos);
		}

		private char next() {
			char c = peek();
			pos++;
			return c;
		}

		private void expect(char c) {
			if (next() != c) {
				throw error("expected '" + c + "'");
			}
		}

	}

}
