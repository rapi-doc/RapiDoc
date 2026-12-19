package com.rapidocui.rapidoc;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class RapiDocJsonTests {

	@Test
	void writesNumbersAsJavaScriptDoes() {
		assertEquals("2", RapiDocJson.number(new BigDecimal("2.0")));
		assertEquals("2", RapiDocJson.number(2.0));
		assertEquals("1.5", RapiDocJson.number(1.5));
		assertEquals("-0.25", RapiDocJson.number(-0.25));
		assertEquals("0", RapiDocJson.number(-0.0));
		assertEquals("10", RapiDocJson.number(10L));
		assertEquals("0.1", RapiDocJson.number(0.1));
		assertEquals("1e+21", RapiDocJson.number(new BigDecimal("1e21")));
		assertEquals("1.5e-7", RapiDocJson.number(1.5e-7));
		assertEquals("123456789012345680000", RapiDocJson.number(1.2345678901234568e20));
	}

	@Test
	void writesStringsAsJavaScriptDoes() {
		assertEquals("\"a\\\"b\\\\c\\n\\u0001é😀\"", RapiDocJson.write("a\"b\\c\n\u0001é😀"));
		assertEquals("\"\\ud800\"", RapiDocJson.write("\ud800"));
		assertEquals("\"\u2028\"", RapiDocJson.write("\u2028"));
	}

	@Test
	void roundTripsAndKeepsKeyOrder() {
		String text = "{\"b\":1,\"a\":[true,false,null,\"x\",1.25,-3],\"c\":{}}";
		assertEquals(text, RapiDocJson.write(RapiDocJson.parse(" " + text + "\n")));
		Map<String, Object> map = new LinkedHashMap<>();
		map.put("z", List.of(1, 2));
		map.put("a", Map.of());
		assertEquals("{\"z\":[1,2],\"a\":{}}", RapiDocJson.write(map));
	}

	@Test
	void readsEscapes() {
		assertEquals("é\n/\"", RapiDocJson.parse("\"\\u00e9\\n\\/\\\"\""));
	}

	@Test
	void rejectsInvalidJson() {
		for (String bad : List.of("", "{", "[1,]", "{\"a\" 1}", "01x", "tru", "\"a", "1 2")) {
			assertThrows(IllegalArgumentException.class, () -> RapiDocJson.parse(bad), bad);
		}
	}

}
